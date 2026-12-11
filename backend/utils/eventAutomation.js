import nodemailer from 'nodemailer';
import { Event } from '../modules/events/models/Event.js';
import { ChannelEngagement } from '../modules/events/models/ChannelEngagement.js';
import { User } from '../modules/auth/models/User.js';
import { Course } from '../modules/courses/models/Course.js';
import { Notification } from '../modules/notifications/models/Notification.js';
import { VoiceReminder } from '../modules/voice-agent/models/VoiceReminder.js';
import { Campaign } from '../modules/ai-calling/models/Campaign.js';
import { CallLog } from '../modules/ai-calling/models/CallLog.js';
import { triggerOmniDimensionCall } from '../modules/ai-calling/controllers/aiCallingController.js';

const MINUTE_MS = 60 * 1000;

export function getCallPolicyForPriority(priority = 'Medium') {
  if (priority === 'High') {
    return { leadMinutes: 60, maxAttempts: 3, windowMinutes: 20 };
  }
  if (priority === 'Low') {
    return { leadMinutes: 15, maxAttempts: 1, windowMinutes: 0 };
  }
  return { leadMinutes: 30, maxAttempts: 2, windowMinutes: 15 };
}

export function combineDateAndTime(dateInput, timeStr) {
  const base = new Date(dateInput);
  if (Number.isNaN(base.getTime())) return null;
  const [hh = '09', mm = '00'] = String(timeStr || '09:00').split(':');
  const year = base.getUTCFullYear();
  const month = base.getUTCMonth();
  const day = base.getUTCDate();
  return new Date(year, month, day, Number(hh), Number(mm), 0, 0);
}

export async function resolveTargetStudents({ scope, departmentId, courseId, creatorId }) {
  if (scope === 'class' && courseId) {
    const course = await Course.findById(courseId).select('enrolledStudents').lean();
    if (!course || !course.enrolledStudents?.length) return [];
    return User.find({ _id: { $in: course.enrolledStudents }, role: 'student', isActive: true })
      .populate('departmentId', 'name code')
      .lean();
  }

  if (scope === 'department' && departmentId) {
    return User.find({ role: 'student', departmentId, isActive: true })
      .populate('departmentId', 'name code')
      .lean();
  }

  if (scope === 'class' && !courseId && creatorId) {
    const teacherCourses = await Course.find({ teacherId: creatorId }).select('enrolledStudents').lean();
    const ids = [...new Set(teacherCourses.flatMap((c) => c.enrolledStudents.map((id) => id.toString())))];
    if (ids.length > 0) {
      return User.find({ _id: { $in: ids }, role: 'student', isActive: true })
        .populate('departmentId', 'name code')
        .lean();
    }
  }

  return User.find({ role: 'student', isActive: true })
    .populate('departmentId', 'name code')
    .lean();
}

export async function detectEventClashes({ date, time, durationMinutes = 60, venue = 'Online', scope = 'campus', departmentId, courseId, creatorId, excludeEventId }) {
  const startAt = combineDateAndTime(date, time);
  if (!startAt) return [];
  const duration = Math.max(15, Number(durationMinutes) || 60);
  const endAt = new Date(startAt.getTime() + duration * MINUTE_MS);

  const dayStart = new Date(startAt);
  dayStart.setDate(dayStart.getDate() - 1);
  const dayEnd = new Date(startAt);
  dayEnd.setDate(dayEnd.getDate() + 2);

  const query = { date: { $gte: dayStart, $lte: dayEnd } };
  if (excludeEventId) query._id = { $ne: excludeEventId };

  const candidates = await Event.find(query).select('title date time durationMinutes venue scope departmentId courseId targetStudents createdBy').lean();
  const normalizedVenue = String(venue || '').trim().toLowerCase();
  const isPhysicalVenue = normalizedVenue && normalizedVenue !== 'online' && normalizedVenue !== 'virtual';

  const proposedStudents = await resolveTargetStudents({ scope, departmentId, courseId, creatorId });
  const proposedIds = new Set(proposedStudents.map((s) => s._id.toString()));

  const clashes = [];
  for (const existing of candidates) {
    const existingStart = combineDateAndTime(existing.date, existing.time);
    if (!existingStart) continue;
    const existingEnd = new Date(existingStart.getTime() + (existing.durationMinutes || 60) * MINUTE_MS);
    const overlaps = startAt < existingEnd && existingStart < endAt;
    if (!overlaps) continue;

    const existingVenue = String(existing.venue || '').trim().toLowerCase();
    if (isPhysicalVenue && existingVenue === normalizedVenue) {
      clashes.push({
        type: 'venue',
        conflictingEventId: existing._id,
        conflictingTitle: existing.title,
        message: `Venue "${existing.venue}" is already booked for "${existing.title}" (${existing.time}).`,
      });
      continue;
    }

    let existingStudentIds = (existing.targetStudents || []).map((id) => id.toString());
    if (existingStudentIds.length === 0) {
      const resolved = await resolveTargetStudents({
        scope: existing.scope,
        departmentId: existing.departmentId,
        courseId: existing.courseId,
        creatorId: existing.createdBy,
      });
      existingStudentIds = resolved.map((s) => s._id.toString());
    }

    const overlapCount = existingStudentIds.filter((id) => proposedIds.has(id)).length;
    if (overlapCount > 0) {
      clashes.push({
        type: 'student',
        conflictingEventId: existing._id,
        conflictingTitle: existing.title,
        overlapCount,
        message: `Student schedule clash: ${overlapCount} student(s) in this class/group already have "${existing.title}" at ${existing.time}.`,
      });
    }
  }

  return clashes;
}

async function sendExternalWebhook(url, payload) {
  if (!url) return false;
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return res.ok;
  } catch (err) {
    console.warn('[EventAutomation] External webhook failed:', err.message);
    return false;
  }
}

export async function sendWhatsAppMessage({ to, studentName, message }) {
  return sendExternalWebhook(process.env.WHATSAPP_WEBHOOK_URL, {
    to,
    studentName,
    message,
  });
}

export function buildIcsContent(event) {
  const start = combineDateAndTime(event.date, event.time) || new Date();
  const end = new Date(start.getTime() + (event.durationMinutes || 60) * MINUTE_MS);
  const fmt = (d) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//IntelliCampus//EventScheduler//EN',
    'BEGIN:VEVENT',
    `UID:${event._id}@intellicampus.edu`,
    `DTSTAMP:${fmt(new Date())}`,
    `DTSTART:${fmt(start)}`,
    `DTEND:${fmt(end)}`,
    `SUMMARY:${event.title}`,
    `LOCATION:${event.venue || 'Online'}`,
    `DESCRIPTION:${(event.description || '').replace(/\r?\n/g, ' ')}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
}

let mailTransporter = null;
function getMailTransporter() {
  if (mailTransporter) return mailTransporter;
  if (!process.env.SMTP_USER || !process.env.SMTP_PASS) return null;
  const port = Number(process.env.SMTP_PORT || 465);
  mailTransporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port,
    secure: port === 465,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS.replace(/\s+/g, ''),
    },
  });
  return mailTransporter;
}

function getApiOrigin() {
  const port = process.env.PORT || 5001;
  return (process.env.API_PUBLIC_URL || `http://localhost:${port}`).replace(/\/$/, '');
}

export async function sendEventAnnouncementEmail({ to, studentName, studentId, event }) {
  if (!to || to.endsWith('@campus.edu') || to.endsWith('@univ.edu')) {
    return false;
  }
  const transporter = getMailTransporter();
  if (!transporter) {
    return sendExternalWebhook(process.env.EMAIL_WEBHOOK_URL, {
      to,
      subject: `[IntelliCampus] ${event.title}`,
      text: `Hi ${studentName}, you are scheduled for ${event.title} at ${event.time} (${event.venue || 'Online'}).`,
    });
  }
  try {
    const pixelUrl = studentId
      ? `${getApiOrigin()}/api/events/${event._id}/track/email?studentId=${studentId}`
      : '';
    const html = `
      <div style="font-family: sans-serif; line-height: 1.5; color: #111827;">
        <p>Hi ${studentName || 'Student'},</p>
        <p>You have an upcoming <strong>${event.priority}</strong> priority event:</p>
        <ul>
          <li><strong>Event:</strong> ${event.title}</li>
          <li><strong>Date:</strong> ${new Date(event.date).toDateString()}</li>
          <li><strong>Time:</strong> ${event.time}</li>
          <li><strong>Venue:</strong> ${event.venue || 'Online'}</li>
        </ul>
        ${event.description ? `<p>${event.description}</p>` : ''}
        <p style="font-size: 12px; color: #6b7280;">A separate Calendar Invite has also been sent to your inbox.</p>
        ${pixelUrl ? `<img src="${pixelUrl}" width="1" height="1" alt="" style="display:none;" />` : ''}
      </div>
    `;

    await transporter.sendMail({
      from: `"IntelliCampus Alerts" <${process.env.SMTP_USER}>`,
      to,
      subject: `[IntelliCampus] ${event.priority} Priority: ${event.title}`,
      text: `Hi ${studentName},\n\nYou have an upcoming ${event.priority} priority event:\n\nEvent: ${event.title}\nDate: ${new Date(event.date).toDateString()}\nTime: ${event.time}\nVenue: ${event.venue || 'Online'}\n\n${event.description || ''}\n`,
      html,
    });
    console.log(`[Email] Announcement sent to ${to} for "${event.title}"`);
    return true;
  } catch (err) {
    console.error(`[Email] Failed for ${to}:`, err.message);
    return false;
  }
}

export async function sendSeparateCalendarInvite({ to, studentName, studentId, event, icsContent }) {
  if (!to || to.endsWith('@campus.edu') || to.endsWith('@univ.edu')) {
    return false;
  }
  const transporter = getMailTransporter();
  if (!transporter) return false;
  try {
    const acceptUrl = studentId
      ? `${getApiOrigin()}/api/events/${event._id}/track/calendar?studentId=${studentId}`
      : `${getApiOrigin()}/api/events/${event._id}/track/calendar`;
    const html = `
      <div style="font-family: sans-serif; line-height: 1.5; color: #111827;">
        <p>Hi ${studentName || 'Student'},</p>
        <p>Add <strong>${event.title}</strong> (${new Date(event.date).toDateString()} at ${event.time}) to your calendar:</p>
        <p style="margin: 16px 0;">
          <a href="${acceptUrl}" style="background:#2563eb;color:#fff;padding:10px 18px;border-radius:6px;text-decoration:none;font-weight:600;">
            Accept &amp; Add to Calendar
          </a>
        </p>
        <p style="font-size: 12px; color: #6b7280;">The .ics calendar file is also attached to this invite.</p>
      </div>
    `;

    await transporter.sendMail({
      from: `"IntelliCampus Calendar" <${process.env.SMTP_USER}>`,
      to,
      subject: `[Calendar Invite] ${event.title}`,
      text: `Hi ${studentName},\n\nAccept & add to your calendar: ${acceptUrl}\n\nEvent: ${event.title}\nDate: ${new Date(event.date).toDateString()} at ${event.time}\nVenue: ${event.venue || 'Online'}\n`,
      html,
      icalEvent: {
        filename: 'event.ics',
        method: 'REQUEST',
        content: icsContent,
      },
    });
    console.log(`[Calendar] Separate invite sent to ${to} for "${event.title}"`);
    return true;
  } catch (err) {
    console.error(`[Calendar] Failed for ${to}:`, err.message);
    return false;
  }
}

export async function sendEventEmailAndCalendar({ to, studentName, studentId, event, icsContent }) {
  const emailSent = await sendEventAnnouncementEmail({ to, studentName, studentId, event });
  const calendarSent = await sendSeparateCalendarInvite({ to, studentName, studentId, event, icsContent });
  return emailSent || calendarSent;
}

export async function dispatchEventAutomations(event, creator) {
  const callTarget = event.callTarget || 'student';
  const notifyAudience = callTarget === 'none' ? (event.targetAudience || 'both') : callTarget;
  const shouldPlaceCalls = Boolean(event.reminderEnabled) && callTarget !== 'none';

  let students = [];
  if (notifyAudience === 'student' || notifyAudience === 'both') {
    students = await resolveTargetStudents({
      scope: event.scope,
      departmentId: event.departmentId,
      courseId: event.courseId,
      creatorId: event.createdBy,
    });
  }

  let teachers = [];
  if (notifyAudience === 'teacher' || notifyAudience === 'both') {
    const teacherFilter = { role: 'teacher', isActive: true };
    if (event.scope === 'department' && event.departmentId) {
      teacherFilter.departmentId = event.departmentId;
    }
    teachers = await User.find(teacherFilter)
      .populate('departmentId', 'name code')
      .lean();
  }

  const recipients = [...students, ...teachers];
  if (recipients.length === 0) {
    return { whatsapp: 0, email: 0, calendar: 0, callsQueued: 0 };
  }

  // Use recipients list for notifications, email, calendar, and calls
  const targetList = recipients;

  const now = new Date();
  const policy = getCallPolicyForPriority(event.priority);
  const eventStart = combineDateAndTime(event.date, event.time) || now;
  const callWindowStart = new Date(eventStart.getTime() - policy.leadMinutes * MINUTE_MS);
  const callWindowEnd = new Date(callWindowStart.getTime() + policy.windowMinutes * MINUTE_MS);
  const firstAttemptAt = callWindowStart > now ? callWindowStart : now;

  // Create in-app Notification for target recipients
  await Promise.all(
    targetList.map((recipient) =>
      Notification.create({
        title: `${event.priority} Priority Event: ${event.title}`,
        message: `${event.title} at ${event.time} (${event.venue || 'Online'}). Sent via WhatsApp, Email & Calendar.`,
        type: event.priority === 'High' ? 'alert' : 'reminder',
        priority: event.priority.toLowerCase(),
        audience: recipient.role || 'student',
        recipientId: recipient._id,
        createdBy: event.createdBy,
      })
    )
  );

  const icsContent = buildIcsContent(event);

  let waSentCount = 0;
  let emailSentCount = 0;

  // Dispatch WhatsApp, Email, Calendar records
  await Promise.all(
    targetList.map(async (student) => {
      const [waSent, emailSent] = await Promise.all([
        sendWhatsAppMessage({
          to: student.phone,
          studentName: student.name,
          message: `Hi ${student.name || 'Student'}, Reminder from IntelliCampus: "${event.title}" on ${new Date(event.date).toDateString()} at ${event.time} (${event.venue || 'Online'}). Priority: ${event.priority}.`,
        }),
        sendEventEmailAndCalendar({
          to: student.email,
          studentName: student.name,
          studentId: student._id,
          event,
          icsContent,
        }),
      ]);

      if (waSent) waSentCount += 1;
      if (emailSent) emailSentCount += 1;

      await ChannelEngagement.findOneAndUpdate(
        { eventId: event._id, studentId: student._id },
        {
          $set: {
            whatsapp: { sent: Boolean(waSent), sentAt: waSent ? now : undefined },
            email: { sent: Boolean(emailSent), sentAt: emailSent ? now : undefined },
            calendar: { sent: Boolean(emailSent), sentAt: emailSent ? now : undefined },
            call: {
              sent: shouldPlaceCalls,
              attempts: 0,
              picked: false,
              lastStatus: shouldPlaceCalls ? 'Pending' : 'Skipped',
            },
          },
        },
        { upsert: true }
      );
    })
  );

  let callsQueued = 0;
  if (shouldPlaceCalls) {
    const campaign = await Campaign.create({
      title: `Event Auto-Call: ${event.title}`,
      createdBy: event.createdBy,
      createdByRole: creator?.role === 'admin' ? 'admin' : 'teacher',
      purpose: 'Important Announcement',
      agentId: process.env.OMNIDIMENSION_AGENT_ID || 'event-priority-agent',
      totalRecipients: targetList.length,
      status: 'active',
      customInstructions: `Remind recipient about ${event.title} at ${event.time} in ${event.venue || 'Online'}. Priority: ${event.priority}.`,
    });

    await CallLog.insertMany(
      targetList.map((recipient) => ({
        campaignId: campaign._id,
        eventId: event._id,
        studentId: recipient._id,
        phoneNumber: recipient.phone || '9999999999',
        studentName: recipient.name,
        priority: event.priority,
        attemptsMade: 0,
        maxAttempts: policy.maxAttempts,
        nextAttemptAt: firstAttemptAt,
        callWindowStart,
        callWindowEnd,
        status: 'Pending',
        outcome: `Scheduled (${policy.maxAttempts} max attempts, ${policy.leadMinutes}m before event)`,
      }))
    );

    await VoiceReminder.insertMany(
      targetList.map((recipient) => ({
        title: `${event.title} — ${event.priority} Priority Call`,
        recipientName: recipient.name,
        recipientPhone: recipient.phone,
        recipientId: recipient._id,
        scheduledAt: firstAttemptAt,
        priority: event.priority,
        status: 'scheduled',
        createdBy: event.createdBy,
      }))
    );

    callsQueued = targetList.length;
  }

  return {
    whatsapp: waSentCount,
    email: emailSentCount,
    calendar: emailSentCount,
    callsQueued,
  };
}

export async function processDueEventCalls(eventId = null) {
  const now = new Date();
  const query = {
    status: { $in: ['Pending', 'No Answer'] },
    $expr: { $lt: ['$attemptsMade', '$maxAttempts'] },
  };
  if (eventId) {
    query.eventId = eventId;
  } else {
    query.eventId = { $ne: null };
    query.nextAttemptAt = { $lte: now };
  }

  const dueLogs = await CallLog.find(query).populate('eventId').populate('studentId', 'departmentId year studentId').limit(25);
  const results = [];

  for (const log of dueLogs) {
    if (!eventId && log.callWindowEnd && now > log.callWindowEnd && log.attemptsMade > 0) {
      log.status = 'No Answer';
      log.outcome = 'Unanswered within priority call window';
      await log.save();
      continue;
    }

    const event = log.eventId;
    const intervalMinutes = log.priority === 'High' ? 10 : 15;
    const callRes = await triggerOmniDimensionCall({
      phoneNumber: log.phoneNumber,
      studentName: log.studentName,
      course: log.studentId?.studentId || 'N/A',
      department: 'Campus',
      year: log.studentId?.year || 1,
      purpose: 'Important Announcement',
      customInstructions: event
        ? `Priority ${log.priority} reminder for "${event.title}" at ${event.time} (${event.venue || 'Online'}).`
        : 'Upcoming campus event reminder.',
      agentId: process.env.OMNIDIMENSION_AGENT_ID || 'event-priority-agent',
    });

    log.attemptsMade += 1;
    if (callRes.success) {
      log.status = process.env.OMNIDIMENSION_API_KEY ? 'Calling' : 'No Answer';
      log.metadata = { ...log.metadata, callId: callRes.callId };
      log.outcome = process.env.OMNIDIMENSION_API_KEY
        ? `OmniDimension call attempt ${log.attemptsMade}/${log.maxAttempts} initiated`
        : `Simulated attempt ${log.attemptsMade}/${log.maxAttempts} — awaiting pickup`;
    } else if (String(callRes.error || '').includes('concurrency_limit_exceeded')) {
      log.attemptsMade -= 1;
      log.status = 'Pending';
      log.outcome = 'Queued (waiting for OmniDimension concurrent call slot)';
      log.nextAttemptAt = new Date(now.getTime() + 2 * MINUTE_MS);
      await log.save();
      results.push(log);
      continue;
    } else {
      log.status = 'Failed';
      log.metadata = { ...log.metadata, error: callRes.error };
      log.outcome = callRes.error || 'Call failed';
    }

    log.nextAttemptAt = new Date(now.getTime() + intervalMinutes * MINUTE_MS);
    await log.save();

    if (event) {
      await ChannelEngagement.findOneAndUpdate(
        { eventId: event._id, studentId: log.studentId?._id || log.studentId },
        {
          $set: {
            'call.sent': true,
            'call.attempts': log.attemptsMade,
            'call.picked': log.status === 'Completed',
            'call.lastStatus': log.status,
            'call.lastAttemptAt': now,
          },
        }
      );
    }

    results.push(log);
  }

  return results;
}

let schedulerTimer = null;
export function startEventCallScheduler() {
  if (schedulerTimer) return;
  schedulerTimer = setInterval(() => {
    processDueEventCalls().catch((err) => {
      console.error('[EventCallScheduler] Error:', err.message);
    });
  }, 30 * 1000);
}
