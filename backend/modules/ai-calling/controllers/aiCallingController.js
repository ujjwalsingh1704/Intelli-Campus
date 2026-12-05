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

// Helper to make outbound calls to OmniDimension API
export async function triggerOmniDimensionCall({ phoneNumber, studentName, course, department, year, purpose, customInstructions, agentId }) {
  const apiKey = process.env.OMNIDIMENSION_API_KEY;
  const OMNI_AGENT_ID = process.env.OMNIDIMENSION_AGENT_ID || agentId;
  const apiUrl = process.env.OMNIDIMENSION_API_URL || 'https://omnidim.io/api/v1';
  const normalizedPhone = normalizePhone(phoneNumber);

  if (!apiKey) {
    console.warn('[OmniDimension] API Key is missing. Mocking outbound call trigger.');
    return { success: true, callId: `mock-call-${Date.now()}-${Math.random().toString(36).substr(2, 9)}` };
  }

  try {
    const payload = {
      agent_id: Number.isNaN(Number(OMNI_AGENT_ID)) ? OMNI_AGENT_ID : Number(OMNI_AGENT_ID),
      to_number: normalizedPhone,
      call_context: {
        studentName,
        course,
        department,
        year,
        purpose,
        customInstructions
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
    const { title, purpose, agentId, recipientIds, customInstructions } = req.body;

    if (!title || !purpose || !recipientIds?.length) {
      return res.status(400).json({ message: 'Missing required campaign parameters' });
    }

    // 1. Resolve recipients
    const recipients = await User.find({
      _id: { $in: recipientIds },
      role: 'student'
    }).populate('departmentId');

    if (!recipients.length) {
      return res.status(404).json({ message: 'No valid student recipients found' });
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
        agentId: campaign.agentId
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

// 4. Test direct Call
export const makeTestCall = async (req, res) => {
  try {
    const { phoneNumber, studentName, purpose, customInstructions, agentId } = req.body;
    if (!phoneNumber || !studentName) {
      return res.status(400).json({ message: 'Missing phone and student identity context' });
    }

    const callResult = await triggerOmniDimensionCall({
      phoneNumber,
      studentName,
      course: 'Test Student',
      department: 'Sandbox',
      year: 1,
      purpose: purpose || 'Important Announcement',
      customInstructions: customInstructions || 'This is a test call.',
      agentId: agentId || 'test-agent'
    });

    if (callResult.success) {
      res.json({ success: true, message: 'Call initiated successfully', callId: callResult.callId });
    } else if (String(callResult.error || '').includes('concurrency_limit_exceeded')) {
      res.status(429).json({
        success: false,
        message: 'OmniDimension call slot is currently busy (1 concurrent call limit). Please retry in a moment.',
        error: callResult.error,
      });
    } else {
      res.status(500).json({ success: false, message: callResult.error || 'Call trigger failed', error: callResult.error });
    }
  } catch (err) {
    console.error('[AI-Calling Logger] makeTestCall Error:', err);
    res.status(500).json({ message: 'Internal server error' });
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

    // Map OmniDimension outcomes to DB status
    let mappedStatus = 'Completed';
    const statusLower = (payload.status || payload.outcome || 'completed').toLowerCase();
    if (statusLower.includes('no-answer') || statusLower.includes('missed') || statusLower.includes('no answer')) {
      mappedStatus = 'No Answer';
    } else if (statusLower.includes('fail') || statusLower.includes('error')) {
      mappedStatus = 'Failed';
    } else if (statusLower.includes('calling') || statusLower.includes('progress')) {
      mappedStatus = 'Calling';
    }

    callLog.status = mappedStatus;
    callLog.duration = duration;
    callLog.transcript = transcript;
    callLog.outcome = outcome;
    callLog.followUpRequired = !!(payload.follow_up_required || payload.followUpRequired || false);
    callLog.metadata = {
      ...callLog.metadata,
      webhookRaw: payload
    };
    await callLog.save();

    if (callLog.eventId) {
      await ChannelEngagement.findOneAndUpdate(
        { eventId: callLog.eventId, studentId: callLog.studentId },
        {
          $set: {
            'call.sent': true,
            'call.picked': mappedStatus === 'Completed',
            'call.lastStatus': mappedStatus,
            'call.attempts': callLog.attemptsMade || 1,
            'call.lastAttemptAt': new Date(),
          },
        }
      );
    }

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
