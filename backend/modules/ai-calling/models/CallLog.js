import mongoose from 'mongoose';

const callLogSchema = new mongoose.Schema(
  {
    campaignId: { type: mongoose.Schema.Types.ObjectId, ref: 'Campaign', required: true },
    eventId: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', index: true },
    studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    phoneNumber: { type: String, required: true, trim: true },
    studentName: { type: String, required: true, trim: true },
    priority: { type: String, enum: ['High', 'Medium', 'Low'], default: 'Medium' },
    attemptsMade: { type: Number, default: 0 },
    maxAttempts: { type: Number, default: 1 },
    nextAttemptAt: { type: Date, index: true },
    callWindowStart: { type: Date },
    callWindowEnd: { type: Date },
    status: {
      type: String,
      enum: ['Pending', 'Calling', 'Completed', 'No Answer', 'Failed'],
      default: 'Pending',
    },
    duration: { type: Number, default: 0 }, // In seconds
    transcript: { type: String, default: '' },
    outcome: { type: String, default: '' },
    followUpRequired: { type: Boolean, default: false },
    metadata: {
      callId: { type: String }, // OmniDimension Call ID for callback correlation
      error: { type: String },
    },
  },
  { timestamps: true }
);

export const CallLog = mongoose.model('CallLog', callLogSchema);
