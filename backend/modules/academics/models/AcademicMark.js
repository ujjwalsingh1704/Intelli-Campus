import mongoose from 'mongoose';

const academicMarkSchema = new mongoose.Schema(
  {
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    courseCode: { type: String, required: true, trim: true },
    title: { type: String, required: true, trim: true },
    credits: { type: Number, default: 4, min: 1, max: 6 },
    mse1: { type: Number, default: 0, min: 0, max: 15 },
    mse2: { type: Number, default: 0, min: 0, max: 15 },
    la: { type: Number, default: 0, min: 0, max: 20 },
    see: { type: Number, default: 0, min: 0, max: 50 },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

academicMarkSchema.index({ studentId: 1, courseCode: 1 }, { unique: true });

export const AcademicMark = mongoose.model('AcademicMark', academicMarkSchema);
