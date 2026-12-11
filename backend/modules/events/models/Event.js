import mongoose from 'mongoose';

const eventSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    date: { type: Date, required: true },
    time: { type: String, required: true },
    durationMinutes: { type: Number, default: 60, min: 15, max: 720 },
    venue: { type: String, trim: true, default: 'Online' },
    priority: { type: String, enum: ['High', 'Medium', 'Low'], default: 'Medium' },
    category: { type: String, default: 'Event' },
    scope: { type: String, enum: ['campus', 'department', 'class'], default: 'campus' },
    targetAudience: { type: String, enum: ['student', 'teacher', 'both'], default: 'both' },
    callTarget: { type: String, enum: ['student', 'teacher', 'both', 'none'], default: 'student' },
    departmentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Department' },
    courseId: { type: mongoose.Schema.Types.ObjectId, ref: 'Course' },
    targetStudents: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    reminderEnabled: { type: Boolean, default: true },
    callPolicy: {
      leadMinutes: { type: Number, default: 30 },
      maxAttempts: { type: Number, default: 2 },
      windowMinutes: { type: Number, default: 15 },
    },
    notificationSummary: {
      whatsapp: { type: Number, default: 0 },
      email: { type: Number, default: 0 },
      calendar: { type: Number, default: 0 },
      callsQueued: { type: Number, default: 0 },
    },
    attendees: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    scheduleTable: {
      columns: [{ type: String }],
      rows: [[{ type: String }]],
    },
    documentName: { type: String, trim: true },
    documentMimeType: { type: String, trim: true },
    documentSize: { type: String, trim: true },
    documentPath: { type: String, trim: true },
  },
  { timestamps: true }
);

export const Event = mongoose.model('Event', eventSchema);
