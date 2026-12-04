import { Course } from '../modules/courses/models/Course.js';
import { Notification } from '../modules/notifications/models/Notification.js';
import { User } from '../modules/auth/models/User.js';

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const DAY_FULL = {
  sun: 0, sunday: 0,
  mon: 1, monday: 1,
  tue: 2, tues: 2, tuesday: 2,
  wed: 3, wednesday: 3,
  thu: 4, thur: 4, thurs: 4, thursday: 4,
  fri: 5, friday: 5,
  sat: 6, saturday: 6,
};

/**
 * Parses schedule strings like "Mon/Wed 09:00 AM", "Tue, Thu 14:30", "Daily 10:00 AM"
 */
export function parseCourseSchedule(scheduleStr) {
  if (!scheduleStr) return { days: [], hour: null, minute: null };
  const text = String(scheduleStr).trim();

  // Extract time (e.g. "09:00 AM", "2:30 PM", "14:00")
  const timeMatch = text.match(/(\d{1,2}):(\d{2})\s*(AM|PM)?/i);
  if (!timeMatch) return { days: [], hour: null, minute: null };

  let hour = Number(timeMatch[1]);
  const minute = Number(timeMatch[2]);
  const meridiem = timeMatch[3]?.toUpperCase();
  if (meridiem === 'PM' && hour < 12) hour += 12;
  if (meridiem === 'AM' && hour === 12) hour = 0;

  if (/daily|every\s*day/i.test(text)) {
    return { days: [1, 2, 3, 4, 5, 6], hour, minute };
  }

  const days = [];
  const tokens = text.toLowerCase().split(/[\s/,&-]+/);
  for (const tok of tokens) {
    if (DAY_FULL[tok] !== undefined && !days.includes(DAY_FULL[tok])) {
      days.push(DAY_FULL[tok]);
    }
  }

  return { days, hour, minute };
}

export async function processTeacherClassReminders(now = new Date()) {
  const courses = await Course.find({ teacherId: { $ne: null } }).lean();
  const todayIndex = now.getDay();
  const dateKey = now.toISOString().slice(0, 10);
  const created = [];

  for (const course of courses) {
    const { days, hour, minute } = parseCourseSchedule(course.schedule);
    if (hour === null || !days.includes(todayIndex)) continue;

    const classStart = new Date(now);
    classStart.setHours(hour, minute, 0, 0);
    const diffMinutes = Math.round((classStart.getTime() - now.getTime()) / 60000);

    // Notify 1 hour prior (between 1 and 60 minutes before class starts)
    if (diffMinutes >= 1 && diffMinutes <= 60) {
      const marker = `[${course.code} ${dateKey}]`;
      const existing = await Notification.findOne({
        recipientId: course.teacherId,
        title: { $regex: course.code },
        message: { $regex: dateKey },
      }).lean();

      if (!existing) {
        const teacher = await User.findById(course.teacherId).select('name email').lean();
        const notif = await Notification.create({
          title: `Upcoming Class in ${diffMinutes} min: ${course.code} — ${course.title}`,
          message: `${marker} Starts at ${course.schedule} in ${course.room || 'Hall A'} (${course.enrolledStudents?.length || 0} students enrolled).`,
          type: 'reminder',
          priority: 'high',
          audience: 'teacher',
          recipientId: course.teacherId,
          createdBy: course.teacherId,
        });
        created.push({ courseCode: course.code, teacherEmail: teacher?.email, diffMinutes, notificationId: notif._id });
      }
    }
  }

  return created;
}

export function getDayLabel(dayIndex) {
  return DAY_NAMES[dayIndex] || '';
}

let classReminderTimer = null;
export function startClassReminderScheduler() {
  if (classReminderTimer) return;
  // Run shortly after boot and then every 60 seconds
  processTeacherClassReminders().catch((err) => console.error('[ClassReminderScheduler]', err.message));
  classReminderTimer = setInterval(() => {
    processTeacherClassReminders().catch((err) => console.error('[ClassReminderScheduler]', err.message));
  }, 60 * 1000);
}
