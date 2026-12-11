import fs from 'fs';
import path from 'path';
import { Event } from '../models/Event.js';
import { ChannelEngagement } from '../models/ChannelEngagement.js';
import { CallLog } from '../../ai-calling/models/CallLog.js';
import { User } from '../../auth/models/User.js';
import { Notification } from '../../notifications/models/Notification.js';
import { parseScheduleFromBuffer, parseEventDetailsFromBuffer } from '../../../utils/documentParser.js';
import {
  buildIcsContent,
  detectEventClashes,
  dispatchEventAutomations,
  getCallPolicyForPriority,
  processDueEventCalls,
  resolveTargetStudents,
  sendEventEmailAndCalendar,
  sendWhatsAppMessage,
} from '../../../utils/eventAutomation.js';

export const getEvents = async (req, res) => {
  try {
    const filter = {};
    if (req.userRole === 'student') {
      filter.$and = [
        {
          $or: [
            { scope: 'campus' },
            { createdBy: req.userId },
            { attendees: req.userId },
            { targetStudents: req.userId },
          ],
        },
        {
          $or: [
            { targetAudience: { $in: ['student', 'both'] } },
            { targetAudience: { $exists: false } },
          ],
        },
      ];
    } else if (req.userRole === 'teacher') {
      filter.$or = [
        { createdBy: req.userId },
        { targetAudience: { $in: ['teacher', 'both'] } },
        { scope: 'campus', targetAudience: { $exists: false } },
      ];
    }
    const events = await Event.find(filter)
      .populate('createdBy', 'name email role')
      .populate('courseId', 'code title')
      .sort({ createdAt: -1, date: 1 });
    res.json(events);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Internal server error' });
  }
};

export const checkEventClash = async (req, res) => {
  try {
    const { date, time, durationMinutes, venue, scope, departmentId, courseId } = req.body;
    if (!date || !time) {
      return res.json({ hasClash: false, clashes: [] });
    }
    const effectiveDept = departmentId || (scope === 'department' ? req.user.departmentId : undefined);
    const clashes = await detectEventClashes({
      date,
      time,
      durationMinutes,
      venue,
      scope,
      departmentId: effectiveDept,
      courseId,
      creatorId: req.userId,
    });
    res.json({ hasClash: clashes.length > 0, clashes });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to check event clashes' });
  }
};

export const createEvent = async (req, res) => {
  try {
    const {
      title,
      description,
      date,
      time,
      durationMinutes = 60,
      venue = 'Online',
      priority = 'Medium',
      category = 'Academic',
      scope = 'campus',
      targetAudience = 'both',
      callTarget = 'student',
      departmentId,
      courseId,
      reminderEnabled = true,
      scheduleTable: rawScheduleTable,
    } = req.body;

    if (!title || !date || !time) {
      return res.status(400).json({ message: 'Title, date, and time are required' });
    }

    const effectiveDept = departmentId || (scope === 'department' ? req.user.departmentId : undefined);
    const clashes = await detectEventClashes({
      date,
      time,
      durationMinutes,
      venue,
      scope,
      departmentId: effectiveDept,
      courseId,
      creatorId: req.userId,
    });

    if (clashes.length > 0) {
      return res.status(409).json({
        message: clashes[0].message,
        clashes,
      });
    }

    const targetStudents = await resolveTargetStudents({
      scope,
      departmentId: effectiveDept,
      courseId,
      creatorId: req.userId,
    });
    const callPolicy = getCallPolicyForPriority(priority);

    let parsedSchedule = null;
    if (rawScheduleTable) {
      try {
        parsedSchedule =
          typeof rawScheduleTable === 'string'
            ? JSON.parse(rawScheduleTable)
            : rawScheduleTable;
      } catch {
        parsedSchedule = null;
      }
    }

    let documentMeta = {};
    if (req.file) {
      const uploadDir = path.resolve(process.cwd(), 'uploads', 'events');
      fs.mkdirSync(uploadDir, { recursive: true });
      const safeName = `${Date.now()}-${req.file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
      const fullPath = path.join(uploadDir, safeName);
      fs.writeFileSync(fullPath, req.file.buffer);

      if (!parsedSchedule) {
        parsedSchedule = parseScheduleFromBuffer(req.file.buffer, req.file.originalname);
      }

      documentMeta = {
        documentName: req.file.originalname,
        documentMimeType: req.file.mimetype,
        documentSize: `${Math.max(1, Math.round(req.file.size / 1024))} KB`,
        documentPath: fullPath,
      };
    }

    const event = await Event.create({
      title,
      description,
      date,
      time,
      durationMinutes: Number(durationMinutes) || 60,
      venue: venue || 'Online',
      priority,
      category,
      scope,
      targetAudience: ['student', 'teacher', 'both'].includes(targetAudience) ? targetAudience : 'both',
      callTarget: ['student', 'teacher', 'both', 'none'].includes(callTarget) ? callTarget : 'student',
      departmentId: effectiveDept || undefined,
      courseId: courseId || undefined,
      targetStudents: targetStudents.map((s) => s._id),
      reminderEnabled: reminderEnabled === true || reminderEnabled === 'true',
      callPolicy,
      createdBy: req.userId,
      ...(parsedSchedule ? { scheduleTable: parsedSchedule } : {}),
      ...documentMeta,
    });

    const notificationSummary = await dispatchEventAutomations(event, req.user);
    event.notificationSummary = notificationSummary;
    await event.save();

    res.status(201).json(event);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Internal server error' });
  }
};

export const parseEventDocument = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'No file uploaded' });
    }
    const { scheduleTable, extractedDetails } = await parseEventDetailsFromBuffer(
      req.file.buffer,
      req.file.originalname
    );
    res.json({
      documentName: req.file.originalname,
      documentSize: `${Math.max(1, Math.round(req.file.size / 1024))} KB`,
      scheduleTable,
      extractedDetails,
    });
  } catch (err) {
    console.error('Document parse error:', err);
    res.status(500).json({ message: 'Failed to parse document' });
  }
};

export const downloadEventDocument = async (req, res) => {
  try {
    const event = await Event.findById(req.params.id).lean();
    if (!event || !event.documentPath || !fs.existsSync(event.documentPath)) {
      return res.status(404).json({ message: 'Document not found' });
    }
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${event.documentName || 'document'}"`
    );
    if (event.documentMimeType) {
      res.setHeader('Content-Type', event.documentMimeType);
    }
    fs.createReadStream(event.documentPath).pipe(res);
  } catch (err) {
    console.error('Download document error:', err);
    res.status(500).json({ message: 'Failed to download document' });
  }
};

export const deleteEvent = async (req, res) => {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) return res.status(404).json({ message: 'Event not found' });
    if (req.userRole === 'teacher' && String(event.createdBy) !== String(req.userId)) {
      return res.status(403).json({ message: 'Not allowed' });
    }
    await event.deleteOne();
    res.json({ message: 'Event deleted' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Internal server error' });
  }
};

export const registerForEvent = async (req, res) => {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) return res.status(404).json({ message: 'Event not found' });
    if (!event.attendees.includes(req.userId)) {
      event.attendees.push(req.userId);
      await event.save();
    }
    await ChannelEngagement.findOneAndUpdate(
      { eventId: event._id, studentId: req.userId },
      { $set: { 'calendar.accepted': true, 'calendar.acceptedAt': new Date() } }
    );
    res.json(event);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Internal server error' });
  }
};

export const getUnansweredCalls = async (req, res) => {
  try {
    let filter = { status: { $in: ['No Answer', 'Hung Up', 'Failed'] } };
    if (req.userRole === 'teacher') {
      const eventOr = [{ createdBy: req.userId }, { scope: 'campus' }];
      if (req.user.departmentId) {
        eventOr.push({ departmentId: req.user.departmentId });
        const deptStudents = await User.find({ role: 'student', departmentId: req.user.departmentId }).select('_id').lean();
        if (deptStudents.length) {
          eventOr.push({ targetStudents: { $in: deptStudents.map((s) => s._id) } });
        }
      }
      const [teacherEvents, teacherCampaigns] = await Promise.all([
        Event.find({ $or: eventOr }).select('_id').lean(),
        (await import('../../ai-calling/models/Campaign.js')).Campaign.find({ createdBy: req.userId }).select('_id').lean(),
      ]);
      filter = {
        ...filter,
        $or: [
          { eventId: { $in: teacherEvents.map((e) => e._id) } },
          { campaignId: { $in: teacherCampaigns.map((c) => c._id) } },
        ],
      };
    }

    const logs = await CallLog.find(filter)
      .populate('eventId', 'title date time venue priority')
      .populate('studentId', 'name email studentId phone')
      .sort({ updatedAt: -1 })
      .limit(50)
      .lean();

    res.json(logs);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to load unanswered calls' });
  }
};

export const triggerEventCallsNow = async (req, res) => {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) return res.status(404).json({ message: 'Event not found' });
    if (req.userRole === 'teacher' && String(event.createdBy) !== String(req.userId)) {
      return res.status(403).json({ message: 'Not allowed' });
    }
    const processed = await processDueEventCalls(event._id);
    res.json({ success: true, processedCount: processed.length, logs: processed });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to trigger event calls' });
  }
};

export const getEventCalendarIcs = async (req, res) => {
  try {
    const event = await Event.findById(req.params.id).lean();
    if (!event) return res.status(404).json({ message: 'Event not found' });
    const ics = buildIcsContent(event);
    res.setHeader('Content-Type', 'text/calendar; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${event.title.replace(/[^a-z0-9]/gi, '_')}.ics"`);
    res.send(ics);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to generate calendar invite' });
  }
};

const TRANSPARENT_GIF = Buffer.from(
  'R0lGODlhAQABAPAAAAAAAAAAACH5BAEAAAAALAAAAAABAAEAAAICRAEAOw==',
  'base64'
);

export const trackEmailOpen = async (req, res) => {
  try {
    const { studentId } = req.query;
    if (studentId) {
      await ChannelEngagement.findOneAndUpdate(
        { eventId: req.params.id, studentId },
        { $set: { 'email.sent': true, 'email.opened': true, 'email.openedAt': new Date() } },
        { upsert: true }
      );
    }
  } catch (err) {
    console.warn('Email tracking error:', err.message);
  }
  res.setHeader('Content-Type', 'image/gif');
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
  res.send(TRANSPARENT_GIF);
};

export const trackCalendarAccept = async (req, res) => {
  try {
    const { studentId } = req.query;
    const event = await Event.findById(req.params.id).lean();
    if (!event) return res.status(404).send('Event not found');

    if (studentId) {
      await ChannelEngagement.findOneAndUpdate(
        { eventId: req.params.id, studentId },
        { $set: { 'calendar.sent': true, 'calendar.accepted': true, 'calendar.acceptedAt': new Date() } },
        { upsert: true }
      );
    }

    const ics = buildIcsContent(event);
    res.setHeader('Content-Type', 'text/calendar; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${event.title.replace(/[^a-z0-9]/gi, '_')}.ics"`
    );
    res.send(ics);
  } catch (err) {
    console.error('Calendar tracking error:', err);
    res.status(500).send('Failed to process calendar invite');
  }
};

export const updateEngagement = async (req, res) => {
  try {
    const { studentId, whatsappRead, emailOpened, calendarAccepted, callPicked } = req.body;
    const targetStudentId = req.userRole === 'student' ? req.userId : (studentId || req.userId);
    const now = new Date();
    const update = {};
    if (whatsappRead !== undefined) {
      update['whatsapp.read'] = Boolean(whatsappRead);
      if (whatsappRead) update['whatsapp.readAt'] = now;
    }
    if (emailOpened !== undefined) {
      update['email.opened'] = Boolean(emailOpened);
      if (emailOpened) update['email.openedAt'] = now;
    }
    if (calendarAccepted !== undefined) {
      update['calendar.accepted'] = Boolean(calendarAccepted);
      if (calendarAccepted) update['calendar.acceptedAt'] = now;
    }
    if (callPicked !== undefined) {
      update['call.picked'] = Boolean(callPicked);
      update['call.lastStatus'] = callPicked ? 'Completed' : 'No Answer';
      update['call.lastAttemptAt'] = now;
    }

    const doc = await ChannelEngagement.findOneAndUpdate(
      { eventId: req.params.id, studentId: targetStudentId },
      { $set: update },
      { new: true, upsert: true }
    );
    res.json(doc);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to update channel engagement' });
  }
};

export const sendNudge = async (req, res) => {
  try {
    const { studentId, eventId, channel } = req.body;
    if (!studentId) return res.status(400).json({ message: 'studentId is required' });
    const student = await User.findOne({ _id: studentId, role: 'student' }).lean();
    if (!student) return res.status(404).json({ message: 'Student not found' });

    const event = eventId ? await Event.findById(eventId).lean() : null;
    const title = event?.title || 'Upcoming Campus Event';
    const eventTime = event?.time || 'Scheduled time';
    const eventVenue = event?.venue || 'Campus';

    let emailSent = false;
    if (event) {
      const icsContent = buildIcsContent(event);
      emailSent = await sendEventEmailAndCalendar({
        to: student.email,
        studentName: student.name,
        studentId: student._id,
        event,
        icsContent,
      });
    }

    let whatsappSent = false;
    if (student.phone) {
      whatsappSent = await sendWhatsAppMessage({
        to: student.phone,
        studentName: student.name,
        message: `Hi ${student.name || 'Student'}, you missed the voice call for "${title}" (${eventTime} at ${eventVenue}). Please check IntelliCampus for details.`,
      });
    }

    await Notification.create({
      title: `Follow-up Nudge: ${title}`,
      message: `You missed the voice call for ${title} (${eventTime} at ${eventVenue}). Please review the details.`,
      type: 'reminder',
      priority: 'high',
      audience: 'student',
      recipientId: student._id,
      createdBy: req.userId,
    });

    res.json({
      success: true,
      whatsappSent,
      emailSent,
      message: emailSent
        ? `Nudge sent via Email + Calendar & in-app alert to ${student.name} (${student.email}).`
        : `In-app follow-up nudge sent to ${student.name} (recommended: ${channel || 'WhatsApp/Email'}).`,
      emailSent,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to send nudge' });
  }
};
