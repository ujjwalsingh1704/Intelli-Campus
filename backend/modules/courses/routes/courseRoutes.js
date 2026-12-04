import express from 'express';
import { Course } from '../models/Course.js';
import { authenticate, authorize, attachUser } from '../../../middleware/auth.js';

const router = express.Router();
router.use(authenticate, attachUser);

/**
 * GET /api/courses
 * Fetch all available courses with student enrollment status
 */
router.get('/', async (req, res) => {
  try {
    const courses = await Course.find().lean();
    
    const formatted = courses.map((course) => {
      const isEnrolled = course.enrolledStudents.some((id) => id.toString() === req.userId);

      return {
        ...course,
        enrolledCount: course.enrolledStudents.length,
        isEnrolled,
      };
    });

    res.json({ success: true, data: formatted });
  } catch (err) {
    console.error('Error fetching courses:', err);
    res.status(500).json({ success: false, message: 'Failed to fetch courses' });
  }
});

/**
 * GET /api/courses/teacher
 * Fetch courses assigned to teacher with populated student roster
 */
router.get('/teacher', authorize('teacher', 'admin'), async (req, res) => {
  try {
    const courses = await Course.find(req.userRole === 'teacher' ? { teacherId: req.userId } : {})
      .populate({
        path: 'enrolledStudents',
        select: 'name email studentId departmentId year phone',
        populate: { path: 'departmentId', select: 'name code' },
      })
      .lean();

    const formatted = courses.map((c) => ({
      _id: c._id,
      code: c.code,
      title: c.title,
      room: c.room,
      schedule: c.schedule,
      capacity: c.capacity,
      studentsCount: c.enrolledStudents.length,
      enrolledRoster: c.enrolledStudents.map((s) => ({
        _id: s._id,
        name: s.name,
        email: s.email,
        studentId: s.studentId || null,
        department: s.departmentId?.name || null,
        year: s.year || null,
        phone: s.phone || null,
      })),
    }));

    res.json({ success: true, data: formatted });
  } catch (err) {
    console.error('Error fetching teacher classes:', err);
    res.status(500).json({ success: false, message: 'Failed to fetch teacher classes' });
  }
});

/**
 * POST /api/courses/:id/enroll
 * Enroll or Drop student from a course
 */
router.post('/:id/enroll', async (req, res) => {
  try {
    if (req.userRole !== 'student') return res.status(403).json({ success: false, message: 'Only students can change course enrollment' });
    const studentId = req.userId;

    const course = await Course.findById(req.params.id);
    if (!course) {
      return res.status(404).json({ success: false, message: 'Course not found' });
    }

    const alreadyEnrolled = course.enrolledStudents.some(
      (id) => id.toString() === studentId
    );

    if (alreadyEnrolled) {
      // Drop course
      course.enrolledStudents = course.enrolledStudents.filter(
        (id) => id.toString() !== studentId
      );
    } else {
      // Check capacity
      if (course.enrolledStudents.length >= course.capacity) {
        return res.status(400).json({ success: false, message: 'Course capacity reached!' });
      }
      course.enrolledStudents.push(studentId);
    }

    await course.save();

    res.json({
      success: true,
      message: alreadyEnrolled ? `Successfully dropped ${course.code}` : `Successfully enrolled in ${course.code}!`,
      enrolled: !alreadyEnrolled,
      newEnrolledCount: course.enrolledStudents.length,
    });
  } catch (err) {
    console.error('Error toggling enrollment:', err);
    res.status(500).json({ success: false, message: 'Failed to update enrollment' });
  }
});

/**
 * POST /api/courses
 * Create a new course (Teacher / Admin action)
 */
router.post('/', authorize('admin', 'teacher'), async (req, res) => {
  try {
    const { code, title, description, instructorName, room, schedule, capacity } = req.body;

    if (!code || !title) {
      return res.status(400).json({ success: false, message: 'Course code and title are required' });
    }

    const existing = await Course.findOne({ code: code.trim().toUpperCase() });
    if (existing) {
      return res.status(400).json({ success: false, message: `Course ${code} already exists!` });
    }

    const newCourse = await Course.create({
      code: code.trim().toUpperCase(),
      title,
      description: description || 'Department elective course.',
      instructorName: req.userRole === 'teacher' ? req.user.name : (instructorName || req.user.name),
      teacherId: req.userRole === 'teacher' ? req.userId : undefined,
      room: room || 'Hall A',
      schedule: schedule || 'Mon/Wed 10:00 AM',
      capacity: capacity ? Number(capacity) : 50,
      enrolledStudents: [],
    });

    res.status(201).json({
      success: true,
      message: `Course ${newCourse.code} created successfully!`,
      data: newCourse,
    });
  } catch (err) {
    console.error('Error creating course:', err);
    res.status(500).json({ success: false, message: 'Failed to create course', error: err.message });
  }
});

/**
 * PUT /api/courses/:id
 * Update an existing course details
 */
router.put('/:id', authorize('admin', 'teacher'), async (req, res) => {
  try {
    const course = await Course.findById(req.params.id);
    if (!course) {
      return res.status(404).json({ success: false, message: 'Course not found' });
    }
    if (req.userRole === 'teacher' && course.teacherId?.toString() !== req.userId) {
      return res.status(403).json({ success: false, message: 'You can only update your assigned courses' });
    }

    const { title, description, instructorName, room, schedule, capacity } = req.body;
    const updates = {};
    if (title !== undefined) updates.title = title;
    if (description !== undefined) updates.description = description;
    if (instructorName !== undefined) updates.instructorName = instructorName;
    if (room !== undefined) updates.room = room;
    if (schedule !== undefined) updates.schedule = schedule;
    if (capacity !== undefined && !Number.isNaN(Number(capacity))) updates.capacity = Number(capacity);

    const updated = await Course.findByIdAndUpdate(
      req.params.id,
      updates,
      { new: true }
    );
    res.json({ success: true, message: 'Course updated successfully', data: updated });
  } catch (err) {
    console.error('Error updating course:', err);
    res.status(500).json({ success: false, message: 'Failed to update course' });
  }
});

export default router;
