import mongoose from 'mongoose';

const submissionSchema = new mongoose.Schema(
  {
    assignmentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Assignment', required: true },
    studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    submittedAt: { type: Date, default: Date.now },
    fileName: { type: String, required: true },
    fileSize: { type: String }, // e.g. "2.4 MB"
    mimeType: { type: String, default: 'application/pdf' },
    filePath: { type: String, default: null },
    grade: { type: String, trim: true, default: null },
    feedback: { type: String, trim: true, default: '' },
    gradedAt: { type: Date, default: null },
    gradedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true }
);

export const Submission = mongoose.model('Submission', submissionSchema);
