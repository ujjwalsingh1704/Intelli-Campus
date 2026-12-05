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
    const { title, description, course, dueDate, attachmentName, attachmentSize, attachmentUrl } = req.body;
    const assignment = await Assignment.create({
      title,
      description,
      course,
      dueDate,
      createdBy: req.userId,
      attachmentName: attachmentName || null,
      attachmentSize: attachmentSize || null,
      attachmentUrl:  attachmentUrl  || null,
    });
    res.status(201).json(assignment);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Internal server error' });
  }
};

export const submitAssignment = async (req, res) => {
  try {
    const { fileName, fileSize } = req.body;
    const assignmentId = req.params.id;
    if (!fileName) {
      return res.status(400).json({ message: 'fileName is required' });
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

    // Upsert submission
    let submission = await Submission.findOne({ assignmentId, studentId: req.userId });
    if (submission) {
      submission.fileName = fileName;
      submission.fileSize = fileSize;
      submission.submittedAt = new Date();
      await submission.save();
    } else {
      submission = await Submission.create({
        assignmentId,
        studentId: req.userId,
        fileName,
        fileSize,
      });
    }

    res.json(submission);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Internal server error' });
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
