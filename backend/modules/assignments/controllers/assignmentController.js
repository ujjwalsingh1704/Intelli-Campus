import fs from 'fs';
import path from 'path';
import { Assignment } from '../models/Assignment.js';
import { Submission } from '../models/Submission.js';
import { Course } from '../../courses/models/Course.js';

export const getAssignments = async (req, res) => {
  try {
    if (req.userRole === 'teacher' || req.userRole === 'admin') {
      const list = await Assignment.find(
        req.userRole === 'teacher' ? { createdBy: req.userId } : {}
      ).sort({ dueDate: 1 });

      const courseCodes = [...new Set(list.map((a) => a.course).filter(Boolean))];
      const courses = await Course.find({ code: { $in: courseCodes } }).select('code enrolledStudents').lean();
      const enrollmentByCourse = new Map(
        courses.map((c) => [c.code, c.enrolledStudents?.length || 0])
      );

      const enriched = await Promise.all(
        list.map(async (a) => {
          const submittedCount = await Submission.countDocuments({ assignmentId: a._id });
          return {
            ...a._doc,
            submitted: submittedCount,
            total: enrollmentByCourse.get(a.course) ?? 0,
          };
        })
      );
      res.json(enriched);
    } else {
      const enrolledCourses = await Course.find({ enrolledStudents: req.userId }).select('code').lean();
      const list = await Assignment.find({ course: { $in: enrolledCourses.map((course) => course.code) } }).sort({ dueDate: 1 });
      const enriched = await Promise.all(
        list.map(async (a) => {
          const submission = await Submission.findOne({
            assignmentId: a._id,
            studentId: req.userId,
          });
          return {
            ...a._doc,
            status: submission ? 'Submitted' : 'In progress',
            submittedFile: submission ? submission.fileName : null,
            grade: submission ? submission.grade : null,
            feedback: submission ? submission.feedback : null,
          };
        })
      );
      res.json(enriched);
    }
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Internal server error' });
  }
};

export const createAssignment = async (req, res) => {
  try {
    const { title, description, course, unit, dueDate, attachmentName, attachmentSize, attachmentUrl } = req.body;
    const targetUnit = unit || 'u1';
    const normalizedCourseCode = String(course || '').trim().toUpperCase();

    const assignment = await Assignment.create({
      title,
      description,
      course: normalizedCourseCode,
      unit: targetUnit,
      dueDate,
      createdBy: req.userId,
      attachmentName: attachmentName || null,
      attachmentSize: attachmentSize || null,
      attachmentUrl:  attachmentUrl  || null,
    });

    // Also attach this assignment to the matching Course unit in MongoDB if the course exists
    const dbCourse = await Course.findOne({ code: normalizedCourseCode });
    if (dbCourse && Array.isArray(dbCourse.units)) {
      const unitIdx = dbCourse.units.findIndex(
        (u) => String(u.id).toLowerCase() === String(targetUnit).toLowerCase()
      );
      if (unitIdx !== -1) {
        dbCourse.units[unitIdx].resources = dbCourse.units[unitIdx].resources || [];
        dbCourse.units[unitIdx].resources.push({
          name: title,
          type: 'Assignment',
          meta: `Due: ${new Date(dueDate).toLocaleDateString()}`,
        });
        await dbCourse.save();
      }
    }

    res.status(201).json(assignment);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Internal server error' });
  }
};

export const submitAssignment = async (req, res) => {
  try {
    const fileName = req.file?.originalname || req.body.fileName;
    const fileSize = req.file
      ? `${Math.max(1, Math.round(req.file.size / 1024))} KB`
      : req.body.fileSize;
    const mimeType = req.file?.mimetype || 'application/pdf';
    const assignmentId = req.params.id;
    if (!fileName) {
      return res.status(400).json({ message: 'Submission file is required' });
    }

    // Check if assignment exists
    const assignment = await Assignment.findById(assignmentId);
    if (!assignment) {
      return res.status(404).json({ message: 'Assignment not found' });
    }

    const course = await Course.findOne({ code: assignment.course }).select('enrolledStudents').lean();
    if (course && !course.enrolledStudents.some((id) => id.toString() === req.userId)) {
      return res.status(403).json({ message: 'You must be enrolled in this course to submit' });
    }

    let filePath = null;
    if (req.file) {
      const uploadDir = path.resolve(process.cwd(), 'uploads', 'submissions');
      fs.mkdirSync(uploadDir, { recursive: true });
      const safeName = `${Date.now()}-${req.userId}-${req.file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
      filePath = path.join(uploadDir, safeName);
      fs.writeFileSync(filePath, req.file.buffer);
    }

    // Upsert submission
    let submission = await Submission.findOne({ assignmentId, studentId: req.userId });
    if (submission) {
      submission.fileName = fileName;
      submission.fileSize = fileSize;
      submission.mimeType = mimeType;
      if (filePath) submission.filePath = filePath;
      submission.submittedAt = new Date();
      await submission.save();
    } else {
      submission = await Submission.create({
        assignmentId,
        studentId: req.userId,
        fileName,
        fileSize,
        mimeType,
        filePath,
      });
    }

    res.json(submission);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Internal server error' });
  }
};

export const getSubmissionFile = async (req, res) => {
  try {
    const submission = await Submission.findOne({
      _id: req.params.submissionId,
      assignmentId: req.params.id,
    }).lean();
    if (!submission || !submission.filePath || !fs.existsSync(submission.filePath)) {
      return res.status(404).json({ message: 'Uploaded submission file not found' });
    }
    if (req.userRole === 'student' && String(submission.studentId) !== String(req.userId)) {
      return res.status(403).json({ message: 'Not allowed' });
    }
    res.setHeader('Content-Type', submission.mimeType || 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `inline; filename="${submission.fileName || 'submission.pdf'}"`
    );
    fs.createReadStream(submission.filePath).pipe(res);
  } catch (err) {
    console.error('Error streaming submission file:', err);
    res.status(500).json({ message: 'Failed to load submission file' });
  }
};

export const getAssignmentSubmissions = async (req, res) => {
  try {
    const assignment = await Assignment.findById(req.params.id).lean();
    if (!assignment) return res.status(404).json({ message: 'Assignment not found' });
    if (req.userRole === 'teacher' && String(assignment.createdBy) !== String(req.userId)) {
      return res.status(403).json({ message: 'Not allowed' });
    }
    const submissions = await Submission.find({ assignmentId: assignment._id })
      .populate('studentId', 'name email studentId')
      .sort({ submittedAt: -1 })
      .lean();
    res.json(submissions);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to load submissions' });
  }
};

export const gradeSubmission = async (req, res) => {
  try {
    const { grade, feedback } = req.body;
    const assignment = await Assignment.findById(req.params.id).lean();
    if (!assignment) return res.status(404).json({ message: 'Assignment not found' });
    if (req.userRole === 'teacher' && String(assignment.createdBy) !== String(req.userId)) {
      return res.status(403).json({ message: 'Not allowed' });
    }
    const submission = await Submission.findOneAndUpdate(
      { _id: req.params.submissionId, assignmentId: assignment._id },
      {
        $set: {
          grade: grade !== undefined ? String(grade).trim() : null,
          feedback: feedback !== undefined ? String(feedback).trim() : '',
          gradedAt: new Date(),
          gradedBy: req.userId,
        },
      },
      { new: true }
    ).populate('studentId', 'name email studentId');
    if (!submission) return res.status(404).json({ message: 'Submission not found' });
    res.json(submission);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to save grade' });
  }
};
