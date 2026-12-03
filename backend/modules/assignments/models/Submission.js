import mongoose from 'mongoose';

const submissionSchema = new mongoose.Schema(
  {
    assignmentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Assignment', required: true },
    studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    submittedAt: { type: Date, default: Date.now },
    fileName: { type: String, required: true },
    fileSize: { type: String }, // e.g. "2.4 MB"
  },
  { timestamps: true }
);

export const Submission = mongoose.model('Submission', submissionSchema);
