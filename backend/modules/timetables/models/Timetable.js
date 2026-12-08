import mongoose from 'mongoose';

const timetableSchema = new mongoose.Schema(
  {
    targetRole: {
      type: String,
      enum: ['student', 'teacher'],
      required: true,
      index: true,
    },
    title: { type: String, required: true, trim: true },
    subtitle: { type: String, trim: true, default: '' },
    documentName: { type: String, required: true, trim: true },
    documentMimeType: { type: String, trim: true, default: 'application/pdf' },
    documentSize: { type: String, trim: true },
    documentPath: { type: String, required: true, trim: true },
    grid: {
      columns: [{ type: String }],
      rows: [[{ type: String }]],
    },
    dailySchedule: [
      {
        day: { type: String },
        dayKey: { type: Number },
        slots: [
          {
            code: { type: String },
            title: { type: String },
            room: { type: String },
            timeLabel: { type: String },
            hour: { type: Number },
            minute: { type: Number },
          },
        ],
      },
    ],
    rawText: { type: String, default: '' },
    uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export const Timetable = mongoose.model('Timetable', timetableSchema);
