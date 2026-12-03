import { Event } from '../../events/models/Event.js';
import { VoiceReminder } from '../../voice-agent/models/VoiceReminder.js';
import { Course } from '../../courses/models/Course.js';
import { Assignment } from '../../assignments/models/Assignment.js';
import { Submission } from '../../assignments/models/Submission.js';
import { AttendanceRecord } from '../../attendance/models/AttendanceRecord.js';
import { calculateStudentAttendancePrediction } from '../../../utils/attendancePredictor.js';
import { Notification } from '../../notifications/models/Notification.js';

export const getDashboard = async (req, res) => {
  try {
    const [events, reminders, notifications, courses] = await Promise.all([
      Event.countDocuments({
        $or: [{ scope: 'campus' }, { attendees: req.userId }],
        date: { $gte: new Date() },
      }),
      VoiceReminder.countDocuments({ recipientId: req.userId, status: 'pending' }),
      Notification.countDocuments({ $or: [{ audience: 'all' }, { audience: 'student' }, { recipientId: req.userId }], readBy: { $ne: req.userId } }),
      Course.find({ enrolledStudents: req.userId }).select('_id code').lean(),
    ]);

    const courseIds = courses.map((course) => course._id);
    const courseCodes = courses.map((course) => course.code);
    const allUpcomingAssignments = await Assignment.find({ course: { $in: courseCodes }, dueDate: { $gte: new Date() } })
      .sort({ dueDate: 1 }).lean();
    const submissions = await Submission.find({ studentId: req.userId, assignmentId: { $in: allUpcomingAssignments.map((a) => a._id) } })
      .select('assignmentId').lean();
    const submittedIds = new Set(submissions.map((s) => s.assignmentId.toString()));
    const pendingAssignments = allUpcomingAssignments.filter((assignment) => !submittedIds.has(assignment._id.toString()));
    const [attendanceRecords, attendancePrediction] = await Promise.all([
      AttendanceRecord.find({ studentId: req.userId }).select('status').lean(),
      calculateStudentAttendancePrediction(req.userId),
    ]);

    res.json({
      upcomingEvents: events,
      assignmentDeadlines: pendingAssignments.length,
      activeReminders: reminders,
      voiceNotifications: notifications,
      attendanceRate: attendanceRecords.length
        ? Math.round((attendanceRecords.filter((r) => r.status === 'present').length / attendanceRecords.length) * 100)
        : null,
      enrolledCourses: courseIds.length,
      attendancePrediction,
      upcomingAssignments: pendingAssignments.slice(0, 5),
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Internal server error' });
  }
};
