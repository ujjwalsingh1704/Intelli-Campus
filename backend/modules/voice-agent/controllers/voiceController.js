import { VoiceReminder } from '../models/VoiceReminder.js';
import { User } from '../../auth/models/User.js';

export const getVoiceReminders = async (req, res) => {
  try {
    const filter =
      req.userRole === 'admin'
        ? {}
        : { $or: [{ createdBy: req.userId }, { recipientId: req.userId }] };

    const reminders = await VoiceReminder.find(filter).sort({ scheduledAt: 1 });
    res.json(reminders);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Internal server error' });
  }
};

export const getVoiceStats = async (req, res) => {
  try {
    const all = await VoiceReminder.find(
      req.userRole === 'teacher' ? { createdBy: req.userId } : {}
    );
    const completed = all.filter((r) => r.status === 'completed');
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const callsToday = all.filter((r) => r.updatedAt >= today).length;

    res.json({
      isActive: true,
      callsToday,
      successRate: all.length ? Math.round((completed.length / all.length) * 100) : 0,
      totalRemindersSent: all.length,
      voiceSuccessRate: all.length ? Math.round((completed.length / all.length) * 100) : 0,
      lastCallTime: all[0]?.updatedAt
        ? new Date(all[0].updatedAt).toLocaleString()
        : 'No calls yet',
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Internal server error' });
  }
};

export const createVoiceReminder = async (req, res) => {
  try {
    const { title, recipientName, recipientPhone, recipientId, scheduledAt, priority, voiceType, language, tone } = req.body;
    if (!title || !scheduledAt) {
      return res.status(400).json({ message: 'Title and scheduledAt are required' });
    }

    if (!['admin', 'teacher'].includes(req.userRole)) {
      return res.status(403).json({ message: 'Only admins and teachers can create reminders' });
    }

    let resolvedRecipientName = recipientName;
    if (req.userRole === 'teacher') {
      if (!recipientId) {
        return res.status(400).json({ message: 'Teachers must select a student recipient' });
      }
      if (String(recipientId) === String(req.userId)) {
        return res.status(403).json({ message: 'Teachers cannot create reminders for themselves' });
      }
      const targetUser = await User.findById(recipientId).select('name role').lean();
      if (!targetUser) {
        return res.status(404).json({ message: 'Target student not found' });
      }
      if (targetUser.role !== 'student') {
        return res.status(403).json({ message: 'Teachers can only create reminders for students' });
      }
      resolvedRecipientName = resolvedRecipientName || targetUser.name;
    }

    const reminder = await VoiceReminder.create({
      title,
      recipientName: resolvedRecipientName || req.user.name,
      recipientPhone,
      recipientId: recipientId || undefined,
      scheduledAt,
      priority,
      voiceType,
      language,
      tone,
      createdBy: req.userId,
    });
    res.status(201).json(reminder);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Internal server error' });
  }
};

export const updateVoiceReminder = async (req, res) => {
  try {
    const existing = await VoiceReminder.findById(req.params.id);
    if (!existing) {
      return res.status(404).json({ message: 'Voice reminder not found' });
    }
    if (req.userRole === 'teacher' && String(existing.createdBy) !== String(req.userId)) {
      return res.status(403).json({ message: 'Not allowed' });
    }
    const allowed = ['title', 'scheduledAt', 'priority', 'status', 'voiceType', 'language', 'tone', 'callDuration', 'completedAt'];
    const updates = {};
    for (const key of allowed) {
      if (req.body[key] !== undefined) updates[key] = req.body[key];
    }
    const reminder = await VoiceReminder.findByIdAndUpdate(req.params.id, updates, {
      new: true,
    });
    res.json(reminder);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Internal server error' });
  }
};
