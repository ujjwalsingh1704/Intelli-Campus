import mongoose from 'mongoose';

const courseSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true, uppercase: true, trim: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, trim: true },
    instructorName: { type: String, required: true, default: 'Dr. Alan Turing' },
    teacherId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    room: { type: String, default: '326, ECE Block' },
    cabin: { type: String, trim: true, default: '326, ECE Block' },
    schedule: { type: String, required: true, default: 'Mon/Wed 09:00 AM' },
    capacity: { type: Number, required: true, default: 60 },
    enrollmentKey: { type: String, trim: true, default: '' },
    academicYear: { type: String, trim: true, default: '2026_27' },
    semester: { type: String, trim: true, default: '7' },
    batch: { type: String, trim: true, default: 'ECE' },
    startDate: { type: String, trim: true, default: '3rd Aug 2026' },
    endDate: { type: String, trim: true, default: '24th Nov 2026' },
    prerequisites: { type: String, trim: true, default: '' },
    courseOutcomes: [{ type: String }],
    units: [
      {
        id: { type: String },
        title: { type: String },
        meta: { type: String },
        content: { type: String },
        resources: [
          {
            name: { type: String },
            type: { type: String },
            meta: { type: String },
          },
        ],
      },
    ],
    sectionA: [
      {
        name: { type: String },
        type: { type: String },
        opened: { type: String },
        dueOrClosed: { type: String },
      },
    ],
    departmentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Department' },
    enrolledStudents: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  },
  { timestamps: true }
);

export const Course = mongoose.model('Course', courseSchema);
