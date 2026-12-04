import { Router } from 'express';
import { AttendanceRecord } from '../models/AttendanceRecord.js';
import { Course } from '../../courses/models/Course.js';
import { authenticate, authorize, attachUser } from '../../../middleware/auth.js';

const router = Router();
router.use(authenticate, attachUser);

router.post('/', authorize('admin', 'teacher'), async (req, res) => {
  try {
    const { courseId, date, records } = req.body;
    if (!courseId || !date || !Array.isArray(records) || records.length === 0) {
      return res.status(400).json({ message: 'courseId, date, and attendance records are required' });
    }
    const course = await Course.findById(courseId).select('enrolledStudents teacherId');
    if (!course) return res.status(404).json({ message: 'Course not found' });
    if (req.userRole === 'teacher' && course.teacherId?.toString() !== req.userId) {
      return res.status(403).json({ message: 'You can only record attendance for your assigned courses' });
    }
    const enrolled = new Set(course.enrolledStudents.map((id) => id.toString()));
    if (records.some((record) => !enrolled.has(String(record.studentId)) || !['present', 'absent'].includes(record.status))) {
      return res.status(400).json({ message: 'Every record must belong to an enrolled student and use present or absent status' });
    }
    const normalizedDate = new Date(date);
    if (Number.isNaN(normalizedDate.getTime())) return res.status(400).json({ message: 'Invalid attendance date' });
    normalizedDate.setUTCHours(0, 0, 0, 0);
    const operations = records.map(({ studentId, status }) => ({
      updateOne: {
        filter: { studentId, courseId, date: normalizedDate },
        update: { $set: { status, markedBy: req.userId } },
        upsert: true,
      },
    }));
    await AttendanceRecord.bulkWrite(operations);
    res.json({ success: true, saved: operations.length });
  } catch (err) {
    console.error('Error saving attendance:', err);
    res.status(500).json({ message: 'Failed to save attendance records' });
  }
});

router.get('/mine', authorize('student'), async (req, res) => {
  try {
    const records = await AttendanceRecord.find({ studentId: req.userId })
      .populate('courseId', 'code title').sort({ date: -1 }).lean();
    res.json(records);
  } catch (err) {
    console.error('Error fetching attendance:', err);
    res.status(500).json({ message: 'Failed to fetch attendance records' });
  }
});

router.get('/course/:courseId', authorize('admin', 'teacher'), async (req, res) => {
  try {
    const course = await Course.findById(req.params.courseId).select('enrolledStudents teacherId').lean();
    if (!course) return res.status(404).json({ message: 'Course not found' });
    if (req.userRole === 'teacher' && course.teacherId?.toString() !== req.userId) {
      return res.status(403).json({ message: 'You can only view attendance for your assigned courses' });
    }
    const records = await AttendanceRecord.find({ courseId: req.params.courseId }).lean();
    const statsByStudent = {};
    for (const id of course.enrolledStudents) {
      statsByStudent[id.toString()] = { present: 0, total: 0, rate: null, atRisk: false };
    }
    for (const r of records) {
      const key = r.studentId.toString();
      if (!statsByStudent[key]) statsByStudent[key] = { present: 0, total: 0, rate: null, atRisk: false };
      statsByStudent[key].total += 1;
      if (r.status === 'present') statsByStudent[key].present += 1;
    }
    for (const key of Object.keys(statsByStudent)) {
      const s = statsByStudent[key];
      s.rate = s.total > 0 ? Math.round((s.present / s.total) * 100) : null;
      s.atRisk = s.rate !== null && s.rate < 75;
    }
    res.json(statsByStudent);
  } catch (err) {
    console.error('Error fetching course attendance:', err);
    res.status(500).json({ message: 'Failed to fetch course attendance' });
  }
});

export default router;
