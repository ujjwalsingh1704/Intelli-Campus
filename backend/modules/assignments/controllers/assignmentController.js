import { Assignment } from '../models/Assignment.js';
import { Submission } from '../models/Submission.js';
import { User } from '../../auth/models/User.js';
import { Course } from '../../courses/models/Course.js';

export const getAssignments = async (req, res) => {
  try {
    if (req.userRole === 'teacher' || req.userRole === 'admin') {
      const list = await Assignment.find(
        req.userRole === 'teacher' ? { createdBy: req.userId } : {}
      ).sort({ dueDate: 1 });
      
      const totalStudents = await User.countDocuments({ role: 'student' });
      
      const enriched = await Promise.all(
        list.map(async (a) => {
          const submittedCount = await Submission.countDocuments({ assignmentId: a._id });
          return {
            ...a._doc,
            submitted: submittedCount,
            total: totalStudents,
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

    // Check if assignment exists
    const assignment = await Assignment.findById(assignmentId);
    if (!assignment) {
      return res.status(404).json({ message: 'Assignment not found' });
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
