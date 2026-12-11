import { Campaign } from '../models/Campaign.js';
import { CallLog } from '../models/CallLog.js';
import { User } from '../../auth/models/User.js';
import { ChannelEngagement } from '../../events/models/ChannelEngagement.js';

function normalizePhone(phone) {
  const digits = String(phone || '').trim();
  if (!digits) return '';
  if (digits.startsWith('+')) return digits;
  const cleaned = digits.replace(/\D/g, '');
  if (cleaned.length === 10) return `+91${cleaned}`;
  return `+${cleaned}`;
}

function normalizePriority(value, fallback = 'Medium') {
  const v = String(value || '').trim().toLowerCase();
  if (v === 'high') return 'High';
  if (v === 'medium') return 'Medium';
  if (v === 'low') return 'Low';
  return fallback;
}

// Helper to make outbound calls to OmniDimension API
export async function triggerOmniDimensionCall({ phoneNumber, studentName, course, department, year, purpose, customInstructions, agentId, priority = 'Medium' }) {
  const apiKey = process.env.OMNIDIMENSION_API_KEY;
  const OMNI_AGENT_ID = process.env.OMNIDIMENSION_AGENT_ID || agentId;
  const apiUrl = process.env.OMNIDIMENSION_API_URL || 'https://omnidim.io/api/v1';
  const normalizedPhone = normalizePhone(phoneNumber);

  if (!apiKey) {
    console.warn('[OmniDimension] API Key is missing. Mocking outbound call trigger.');
    return { success: true, callId: `mock-call-${Date.now()}-${Math.random().toString(36).substr(2, 9)}` };
  }

  try {
    const cleanInstructions = String(customInstructions || '').trim();
    const payload = {
      agent_id: Number.isNaN(Number(OMNI_AGENT_ID)) ? OMNI_AGENT_ID : Number(OMNI_AGENT_ID),
      to_number: normalizedPhone,
      custom_instructions: cleanInstructions,
      call_context: {
        studentName,
        student_name: studentName,
        course,
        department,
        year,
        purpose,
        reason_for_call: purpose,
        priority,
        customInstructions: cleanInstructions,
        custom_instructions: cleanInstructions,
        instructions: cleanInstructions,
        message: cleanInstructions,
      }
    };

    console.log(`[OmniDimension] Calling ${apiUrl}/calls/dispatch with payload:`, JSON.stringify(payload));

    const response = await fetch(`${apiUrl}/calls/dispatch`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify(payload)
    });

    const rawText = await response.text();
    let data = {};
    try { data = JSON.parse(rawText); } catch { data = { message: rawText }; }
    if (!response.ok) {
      throw new Error(data.message || data.error || `API error with status ${response.status}: ${rawText}`);
    }

    return {
      success: true,
      callId: data.call_id || data.id || data.request_id || `omni-call-${Date.now()}`
    };
  } catch (err) {
    console.error(`[OmniDimension] Call trigger failed for ${studentName}:`, err.message);
    return {
      success: false,
      error: err.message
    };
  }
}

// 1. Create a Calling Campaign
export const createCampaign = async (req, res) => {
  try {
    const { title, purpose, agentId, recipientIds, customInstructions, priority } = req.body;
    const callPriority = normalizePriority(priority, 'Medium');

    if (!title || !purpose || !recipientIds?.length) {
      return res.status(400).json({ message: 'Missing required campaign parameters' });
    }

    // 1. Resolve recipients (Admin can target students and teachers; Teachers can only target students in their dept)
    const allowedRoles = req.userRole === 'admin' ? ['student', 'teacher'] : ['student'];
    const recipients = await User.find({
      _id: { $in: recipientIds },
      role: { $in: allowedRoles }
    }).populate('departmentId');

    if (!recipients.length) {
      return res.status(404).json({ message: 'No valid recipients found' });
    }

    // 2. Role checks and department isolation
    if (req.userRole === 'teacher') {
      const teacherDept = req.user.departmentId?.toString();
      if (!teacherDept) {
        return res.status(403).json({ message: 'Teacher is not assigned to any department' });
      }

      // Check if any student belongs to other department
      const unauthorizedRecipients = recipients.filter(
        student => student.departmentId?._id?.toString() !== teacherDept
      );

      if (unauthorizedRecipients.length > 0) {
        return res.status(403).json({
          message: 'Access Denied: Teacher can only initiate campaign for students in their assigned department',
          unauthorizedCount: unauthorizedRecipients.length
        });
      }
    }

    // 3. Create Campaign entry in DB
    const campaign = new Campaign({
      title,
      createdBy: req.userId,
      createdByRole: req.userRole,
      purpose,
      agentId: process.env.OMNIDIMENSION_AGENT_ID || agentId || 'default-agent',
      totalRecipients: recipients.length,
      status: 'active',
      customInstructions
    });
    await campaign.save();

    // 4. Create Call Logs & Trigger Calls sequentially to respect concurrency limits
    for (const student of recipients) {
      const callLog = new CallLog({
        campaignId: campaign._id,
        studentId: student._id,
        phoneNumber: student.phone || '9999999999',
        studentName: student.name,
        priority: callPriority,
        status: 'Calling',
        maxAttempts: 2,
      });
      await callLog.save();

      const callResult = await triggerOmniDimensionCall({
        phoneNumber: student.phone || '9999999999',
        studentName: student.name,
        course: student.studentId || 'N/A',
        department: student.departmentId?.name || 'N/A',
        year: student.year || 1,
        purpose,
        customInstructions,
        agentId: campaign.agentId,
        priority: callPriority,
      });

      if (callResult.success) {
        callLog.attemptsMade = 1;
        callLog.metadata = { callId: callResult.callId };
        callLog.outcome = 'OmniDimension call initiated';
      } else if (String(callResult.error || '').includes('concurrency_limit_exceeded')) {
        callLog.status = 'Pending';
        callLog.outcome = 'Queued (waiting for OmniDimension call slot)';
        callLog.nextAttemptAt = new Date(Date.now() + 2 * 60 * 1000);
      } else {
        callLog.attemptsMade = 1;
        callLog.status = 'Failed';
        callLog.metadata = { error: callResult.error };
        callLog.outcome = callResult.error || 'Connection failed';
      }
      await callLog.save();
    }

    // Refresh campaign status if needed
    res.status(201).json(campaign);
  } catch (err) {
    console.error('[AI-Calling Logger] createCampaign Error:', err);
    res.status(500).json({ message: 'Internal server error' });
  }
};

// 2. Get Campaigns List
export const getCampaigns = async (req, res) => {
  try {
    const filter = req.userRole === 'admin' ? {} : { createdBy: req.userId };
    const campaigns = await Campaign.find(filter).sort({ createdAt: -1 });
    res.json(campaigns);
  } catch (err) {
    console.error('[AI-Calling Logger] getCampaigns Error:', err);
    res.status(500).json({ message: 'Internal server error' });
  }
};

// 3. Get Campaign details and logs
export const getCampaignDetails = async (req, res) => {
  try {
    const campaign = await Campaign.findById(req.params.id);
    if (!campaign) {
      return res.status(404).json({ message: 'Campaign not found' });
    }

    // Auth validation
    if (req.userRole !== 'admin' && campaign.createdBy.toString() !== req.userId) {
      return res.status(403).json({ message: 'Access Denied: You did not initiate this campaign' });
    }

    const logs = await CallLog.find({ campaignId: campaign._id }).populate('studentId', '-password');
    res.json({ campaign, logs });
  } catch (err) {
    console.error('[AI-Calling Logger] getCampaignDetails Error:', err);
    res.status(500).json({ message: 'Internal server error' });
  }
};

function parseDurationSeconds(val) {
  if (typeof val === 'number' && !Number.isNaN(val)) return Math.round(val);
  const str = String(val || '').trim();
  if (!str) return 0;
  // Formats like "0.00:26.00" or "0:0" or "01:12"
  const cleaned = str.replace(/^\d+\./, '');
  const parts = cleaned.split(':').map((p) => parseFloat(p) || 0);
  if (parts.length === 2) return Math.round(parts[0] * 60 + parts[1]);
  if (parts.length === 3) return Math.round(parts[0] * 3600 + parts[1] * 60 + parts[2]);
  return Math.round(parseFloat(str) || 0);
}

function mapOmniStatus(rawStatus = '', rawOutcome = '', duration = 0) {
  const secs = parseDurationSeconds(duration);
  const combined = `${rawStatus} ${rawOutcome}`.toLowerCase();
  if (
    combined.includes('no-answer') ||
    combined.includes('no_answer') ||
    combined.includes('missed') ||
    combined.includes('no answer') ||
    combined.includes('declined') ||
    combined.includes('rejected') ||
    combined.includes('busy') ||
    combined.includes('cancel')
  ) {
    return { status: 'Hung Up', outcome: 'Hung up without answering' };
  }
  if (combined.includes('fail') || combined.includes('error')) {
    return { status: 'Failed', outcome: rawOutcome || rawStatus || 'Call failed' };
  }
  if (
    combined.includes('calling') ||
    combined.includes('ringing') ||
    combined.includes('queued') ||
    combined.includes('initiated') ||
    combined.includes('progress')
  ) {
    return { status: 'Calling', outcome: rawOutcome || 'Call in progress' };
  }
  if (secs === 0 && (combined.includes('hangup') || combined.includes('hung') || combined.includes('ended') || combined.includes('complete'))) {
    return { status: 'Hung Up', outcome: 'Hung up without answering' };
  }
  return {
    status: 'Completed',
    outcome: secs > 0 ? `Completed (${secs}s)` : (rawOutcome || 'Call completed'),
  };
}

async function recordChannelEngagementForCall(callLog, mappedStatus) {
  if (!callLog.studentId) return;
  await ChannelEngagement.findOneAndUpdate(
    { eventId: callLog.eventId || null, studentId: callLog.studentId },
    {
      $set: {
        'call.sent': true,
        'call.picked': mappedStatus === 'Completed',
        'call.lastStatus': mappedStatus,
        'call.attempts': callLog.attemptsMade || 1,
        'call.lastAttemptAt': new Date(),
      },
    },
    { upsert: true }
  );
}

// 4. Test direct Call (creates a trackable Campaign + CallLog)
export const makeTestCall = async (req, res) => {
  try {
    const { phoneNumber, studentName, studentId, purpose, customInstructions, agentId, priority } = req.body;
    const callPriority = normalizePriority(priority, 'Low');
    if (!phoneNumber || !studentName) {
      return res.status(400).json({ message: 'Missing phone and student identity context' });
    }

    const effectiveAgentId = process.env.OMNIDIMENSION_AGENT_ID || agentId || 'default-agent';
    const campaign = await Campaign.create({
      title: `Quick Call: ${studentName}`,
      createdBy: req.userId,
      createdByRole: req.userRole,
      purpose: purpose || 'Important Announcement',
      agentId: effectiveAgentId,
      totalRecipients: 1,
      status: 'active',
      customInstructions: customInstructions || `${purpose || 'Important Announcement'} from your professor.`,
    });

    const callLog = await CallLog.create({
      campaignId: campaign._id,
      studentId: studentId || undefined,
      phoneNumber: normalizePhone(phoneNumber),
      studentName,
      priority: callPriority,
      status: 'Calling',
      maxAttempts: 2,
      attemptsMade: 1,
      outcome: 'Initiating OmniDimension call...',
    });

    const callResult = await triggerOmniDimensionCall({
      phoneNumber,
      studentName,
      course: 'Quick Call',
      department: req.user?.departmentId?.name || 'Department',
      year: 1,
      purpose: purpose || 'Important Announcement',
      customInstructions: customInstructions || 'This is a quick faculty call.',
      agentId: effectiveAgentId,
      priority: callPriority,
    });

    if (callResult.success) {
      callLog.metadata = { callId: callResult.callId };
      callLog.outcome = 'OmniDimension call initiated';
      await callLog.save();
      res.json({
        success: true,
        message: 'Call initiated successfully',
        callId: callResult.callId,
        campaignId: campaign._id,
        callLogId: callLog._id,
        priority: callPriority,
      });
    } else if (String(callResult.error || '').includes('concurrency_limit_exceeded')) {
      callLog.status = 'Pending';
      callLog.outcome = 'Queued (waiting for OmniDimension call slot)';
      await callLog.save();
      res.status(429).json({
        success: false,
        message: 'OmniDimension call slot is currently busy (1 concurrent call limit). Please retry in a moment.',
        error: callResult.error,
        campaignId: campaign._id,
      });
    } else {
      callLog.status = 'Failed';
      callLog.outcome = callResult.error || 'Connection failed';
      callLog.metadata = { error: callResult.error };
      await callLog.save();
      await Campaign.findByIdAndUpdate(campaign._id, { status: 'completed' });
      res.status(500).json({
        success: false,
        message: callResult.error || 'Call trigger failed',
        error: callResult.error,
        campaignId: campaign._id,
      });
    }
  } catch (err) {
    console.error('[AI-Calling Logger] makeTestCall Error:', err);
    res.status(500).json({ message: 'Internal server error' });
  }
};

// 4b. Sync active Calling logs with OmniDimension API (fallback when webhook cannot reach localhost)
export const syncCallLogs = async (req, res) => {
  try {
    const apiKey = process.env.OMNIDIMENSION_API_KEY;
    const apiUrl = process.env.OMNIDIMENSION_API_URL || 'https://omnidim.io/api/v1';

    const query = { status: { $in: ['Calling', 'Pending'] } };
    if (req.body?.campaignId) query.campaignId = req.body.campaignId;

    const activeLogs = await CallLog.find(query).sort({ createdAt: -1 }).limit(30);
    let updatedCount = 0;

    let omniLogs = [];
    if (apiKey && activeLogs.length > 0) {
      try {
        const listRes = await fetch(`${apiUrl}/calls/logs?page=1&page_size=25`, {
          headers: { Authorization: `Bearer ${apiKey}` },
        });
        if (listRes.ok) {
          const listJson = await listRes.json();
          omniLogs = Array.isArray(listJson.call_log_data) ? listJson.call_log_data : [];
        }
      } catch {
        omniLogs = [];
      }
    }

    for (const log of activeLogs) {
      const callId = log.metadata?.callId;
      if (!apiKey || String(callId || '').startsWith('mock-call-')) continue;

      const normLogPhone = normalizePhone(log.phoneNumber);
      let item = omniLogs.find(
        (x) =>
          (callId && String(x.id) === String(callId)) ||
          (normLogPhone && normalizePhone(x.to_number) === normLogPhone)
      );

      if (!item && callId && !String(callId).startsWith('omni-call-')) {
        try {
          const r = await fetch(`${apiUrl}/calls/${callId}`, {
            headers: { Authorization: `Bearer ${apiKey}` },
          });
          if (r.ok) {
            const d = await r.json();
            item = d.data || d.call || d;
          }
        } catch {
          // ignore
        }
      }

      if (!item) continue;
      const rawStatus = item.call_status || item.status || item.state || '';
      const rawOutcome = item.hangup_reason || item.disconnect_reason || item.end_reason || item.outcome || '';
      const duration = parseDurationSeconds(item.call_duration ?? item.duration ?? 0);
      const transcript = item.call_conversation || item.transcript || item.summary || log.transcript;

      const mapped = mapOmniStatus(rawStatus, rawOutcome, duration);
      if (mapped.status !== log.status) {
        log.status = mapped.status;
        log.outcome = mapped.outcome;
        log.duration = duration;
        if (transcript) log.transcript = transcript;
        log.metadata = { ...log.metadata, omniId: item.id, omniLatest: item };
        await log.save();
        await recordChannelEngagementForCall(log, mapped.status);
        updatedCount += 1;

        const allLogs = await CallLog.find({ campaignId: log.campaignId });
        if (allLogs.every((l) => l.status !== 'Calling' && l.status !== 'Pending')) {
          await Campaign.findByIdAndUpdate(log.campaignId, { status: 'completed' });
        }
      }
    }

    res.json({ success: true, checked: activeLogs.length, updatedCount });
  } catch (err) {
    console.error('[AI-Calling Logger] syncCallLogs Error:', err);
    res.status(500).json({ message: 'Failed to sync call logs' });
  }
};

// 5. Handle Webhook Callback
export const handleWebhook = async (req, res) => {
  try {
    const payload = req.body;
    console.log('[OmniDimension Webhook] Received Call Result Payload:', JSON.stringify(payload));

    const callId = payload.call_id || payload.id || payload.callId || payload.metadata?.call_id;
    const phoneNumber = payload.phone_number || payload.phoneNumber || payload.to;
    const duration = payload.duration || payload.call_duration || payload.call_report?.duration || 0;
    const transcript = payload.transcript || payload.call_report?.full_conversation || payload.summary || '';
    const outcome = payload.outcome || payload.call_report?.sentiment || 'No sentiment data';

    if (!callId && !phoneNumber) {
      return res.status(400).json({ message: 'Webhook payload missing correlation variables (callId or phoneNumber)' });
    }

    // Try finding by Call ID first, then fallback to phoneNumber and status 'Calling'
    let callLog = null;
    if (callId) {
      callLog = await CallLog.findOne({ 'metadata.callId': callId });
    }
    if (!callLog && phoneNumber) {
      callLog = await CallLog.findOne({
        phoneNumber,
        status: { $in: ['Calling', 'No Answer', 'Pending'] },
      }).sort({ createdAt: -1 });
    }

    if (!callLog) {
      console.warn('[OmniDimension Webhook] CallLog matching the webhook payload could not be found.');
      return res.status(404).json({ message: 'Matching call log not found' });
    }

    // Map OmniDimension outcomes to DB status (including hangup / declined / busy)
    const mapped = mapOmniStatus(
      payload.status || '',
      payload.disconnect_reason || payload.end_reason || outcome,
      duration
    );
    const mappedStatus = mapped.status;

    callLog.status = mappedStatus;
    callLog.duration = duration;
    callLog.transcript = transcript;
    callLog.outcome = outcome !== 'No sentiment data' ? outcome : mapped.outcome;
    callLog.followUpRequired = !!(payload.follow_up_required || payload.followUpRequired || false);
    callLog.metadata = {
      ...callLog.metadata,
      webhookRaw: payload
    };
    await callLog.save();

    await recordChannelEngagementForCall(callLog, mappedStatus);

    // Check if entire campaign status needs updating
    const allCampaignLogs = await CallLog.find({ campaignId: callLog.campaignId });
    const isCompleted = allCampaignLogs.every(log => log.status !== 'Calling' && log.status !== 'Pending');
    if (isCompleted) {
      await Campaign.findByIdAndUpdate(callLog.campaignId, { status: 'completed' });
    }

    res.json({ success: true, message: 'CallLog updated successfully' });
  } catch (err) {
    console.error('[OmniDimension Webhook] Error processing endpoint callback:', err);
    res.status(500).json({ message: 'Internal server error' });
  }
};
