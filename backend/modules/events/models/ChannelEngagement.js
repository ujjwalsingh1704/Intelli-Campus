import mongoose from 'mongoose';

const channelEngagementSchema = new mongoose.Schema(
  {
    eventId: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true, index: true },
    studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    whatsapp: {
      sent: { type: Boolean, default: false },
      sentAt: { type: Date },
      read: { type: Boolean, default: false },
      readAt: { type: Date },
    },
    email: {
      sent: { type: Boolean, default: false },
      sentAt: { type: Date },
      opened: { type: Boolean, default: false },
      openedAt: { type: Date },
    },
    calendar: {
      sent: { type: Boolean, default: false },
      sentAt: { type: Date },
      accepted: { type: Boolean, default: false },
      acceptedAt: { type: Date },
    },
    call: {
      sent: { type: Boolean, default: false },
      attempts: { type: Number, default: 0 },
      picked: { type: Boolean, default: false },
      lastStatus: { type: String, default: 'Pending' },
      lastAttemptAt: { type: Date },
    },
  },
  { timestamps: true }
);

channelEngagementSchema.index({ eventId: 1, studentId: 1 }, { unique: true });

export const ChannelEngagement = mongoose.model('ChannelEngagement', channelEngagementSchema);
