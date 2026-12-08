import mongoose from 'mongoose';

const assignmentSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String },
    course: { type: String, required: true, trim: true },
    unit: { type: String, default: 'u1', trim: true },
    dueDate: { type: Date, required: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    attachmentName: { type: String, default: null },
    attachmentSize: { type: String, default: null },
    attachmentUrl:  { type: String, default: null },
  },
  { timestamps: true }
);

export const Assignment = mongoose.model('Assignment', assignmentSchema);
