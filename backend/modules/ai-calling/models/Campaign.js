import mongoose from 'mongoose';

const campaignSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    createdByRole: { type: String, enum: ['admin', 'teacher'], required: true },
    purpose: {
      type: String,
      enum: [
        'Attendance Reminder',
        'Assignment Reminder',
        'Placement Reminder',
        'Placement Update',
        'Exam & Timetable Notice',
        'Fee Reminder',
        'Faculty Meeting / Notice',
        'Important Announcement',
        'Parent Notification',
        'Custom Message',
      ],
      required: true,
    },
    agentId: { type: String, required: true },
    totalRecipients: { type: Number, default: 0 },
    status: { type: String, enum: ['pending', 'active', 'completed', 'failed'], default: 'pending' },
    customInstructions: { type: String, trim: true },
  },
  { timestamps: true }
);

export const Campaign = mongoose.model('Campaign', campaignSchema);
