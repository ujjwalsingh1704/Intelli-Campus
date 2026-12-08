import { Event } from '../../events/models/Event.js';
import { User } from '../../auth/models/User.js';
import { VoiceReminder } from '../../voice-agent/models/VoiceReminder.js';
import { Course } from '../../courses/models/Course.js';
import { Assignment } from '../../assignments/models/Assignment.js';
import { processTeacherClassReminders } from '../../../utils/classReminderScheduler.js';

async function buildTeacherStudentFilter(teacherId, departmentId) {
  const teacherCourses = await Course.find({ teacherId }).select('enrolledStudents').lean();
  const enrolledIds = [];
  for (const c of teacherCourses) {
    for (const sid of c.enrolledStudents || []) {
      enrolledIds.push(sid);
    }
  }
  const orClauses = [];
  if (enrolledIds.length > 0) {
    orClauses.push({ _id: { $in: enrolledIds } });
  }
  if (departmentId) {
    orClauses.push({ departmentId });
  }
  if (orClauses.length === 0) {
    return { role: 'student', _id: { $in: [] } };
  }
  return { role: 'student', $or: orClauses };
}

export const getDashboard = async (req, res) => {
  try {
    const studentFilter = await buildTeacherStudentFilter(req.userId, req.user.departmentId);

    const [myEvents, voiceRequests, students, coursesCount, assignmentsCount] = await Promise.all([
      Event.countDocuments({ createdBy: req.userId, date: { $gte: new Date() } }),
      VoiceReminder.countDocuments({ createdBy: req.userId, status: 'pending' }),
      User.countDocuments(studentFilter),
      Course.countDocuments({ teacherId: req.userId }),
      Assignment.countDocuments({ createdBy: req.userId, dueDate: { $gte: new Date() } }),
    ]);

    res.json({
      upcomingClasses: coursesCount,
      pendingAssignments: assignmentsCount,
      studentCount: students,
      voiceRequests,
      upcomingEvents: myEvents,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Internal server error' });
  }
};

export const getStudents = async (req, res) => {
  try {
    const filter = await buildTeacherStudentFilter(req.userId, req.user.departmentId);
    const students = await User.find(filter).select('-password').populate('departmentId', 'name code');
    res.json(students);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Internal server error' });
  }
};

export const checkClassReminders = async (req, res) => {
  try {
    const created = await processTeacherClassReminders(new Date());
    res.json({ success: true, triggered: created.length, reminders: created });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to check class reminders' });
  }
};
