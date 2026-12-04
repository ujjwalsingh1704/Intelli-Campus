import { Event } from '../../events/models/Event.js';
import { User } from '../../auth/models/User.js';
import { VoiceReminder } from '../../voice-agent/models/VoiceReminder.js';
import { Course } from '../../courses/models/Course.js';
import { Assignment } from '../../assignments/models/Assignment.js';
import { processTeacherClassReminders } from '../../../utils/classReminderScheduler.js';

export const getDashboard = async (req, res) => {
  try {
    const studentFilter = { role: 'student' };
    if (req.user.departmentId) {
      studentFilter.departmentId = req.user.departmentId;
    }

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
    const filter = { role: 'student' };
    if (req.user.departmentId) filter.departmentId = req.user.departmentId;
    const students = await User.find(filter).select('-password');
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
