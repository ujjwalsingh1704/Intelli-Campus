import mongoose from 'mongoose';

const courseSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true, uppercase: true, trim: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, trim: true },
    instructorName: { type: String, required: true, default: 'Dr. Alan Turing' },
    teacherId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    room: { type: String, required: true, default: 'Hall A' },
    schedule: { type: String, required: true, default: 'Mon/Wed 09:00 AM' },
    capacity: { type: Number, required: true, default: 60 },
    departmentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Department' },
    enrolledStudents: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  },
  { timestamps: true }
);

export const Course = mongoose.model('Course', courseSchema);
