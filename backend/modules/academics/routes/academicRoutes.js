import { Router } from 'express';
import { AcademicMark } from '../models/AcademicMark.js';
import { User } from '../../auth/models/User.js';
import { authenticate, authorize, attachUser } from '../../../middleware/auth.js';

const router = Router();
router.use(authenticate, attachUser);

// Students: view-only access to their own marks
router.get('/mine', authorize('student'), async (req, res) => {
  try {
    const marks = await AcademicMark.find({ studentId: req.userId })
      .sort({ courseCode: 1 })
      .lean();
    res.json(marks);
  } catch (err) {
    console.error('Error fetching student marks:', err);
    res.status(500).json({ message: 'Failed to load academic marks' });
  }
});

// Teachers & Admins: view a student's marks
router.get('/student/:studentId', authorize('teacher', 'admin'), async (req, res) => {
  try {
    const marks = await AcademicMark.find({ studentId: req.params.studentId })
      .sort({ courseCode: 1 })
      .lean();
    res.json(marks);
  } catch (err) {
    console.error('Error fetching marks for student:', err);
    res.status(500).json({ message: 'Failed to load student marks' });
  }
});

// Teachers ONLY: update a student's academic marks
router.put('/student/:studentId', authorize('teacher'), async (req, res) => {
  try {
    const student = await User.findOne({
      _id: req.params.studentId,
      role: 'student',
    }).lean();
    if (!student) {
      return res.status(404).json({ message: 'Student not found' });
    }

    const entries = Array.isArray(req.body.marks) ? req.body.marks : [];
    if (entries.length === 0) {
      return res.status(400).json({ message: 'Marks array is required' });
    }

    const clamp = (val, max) => Math.min(max, Math.max(0, Number(val) || 0));

    const ops = entries.map((m) => ({
      updateOne: {
        filter: {
          studentId: req.params.studentId,
          courseCode: String(m.code || m.courseCode).trim(),
        },
        update: {
          $set: {
            title: String(m.title || m.code || m.courseCode).trim(),
            credits: Number(m.credits) || 4,
            mse1: clamp(m.mse1, 15),
            mse2: clamp(m.mse2, 15),
            la: clamp(m.la, 20),
            see: clamp(m.see, 50),
            updatedBy: req.userId,
          },
        },
        upsert: true,
      },
    }));

    await AcademicMark.bulkWrite(ops);
    const updated = await AcademicMark.find({ studentId: req.params.studentId })
      .sort({ courseCode: 1 })
      .lean();
    res.json(updated);
  } catch (err) {
    console.error('Error updating student marks:', err);
    res.status(500).json({ message: 'Failed to update student marks' });
  }
});

export default router;
