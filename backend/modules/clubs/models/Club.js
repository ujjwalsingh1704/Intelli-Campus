import mongoose from 'mongoose';

const clubEventSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    category: { type: String, trim: true, default: 'Hackathon' },
    date: { type: String, required: true, trim: true },
    venue: { type: String, trim: true, default: 'Campus Auditorium' },
    description: { type: String, trim: true, default: '' },
  },
  { timestamps: true }
);

const clubApplicationSchema = new mongoose.Schema(
  {
    studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    fullName: { type: String, required: true, trim: true },
    studentUsn: { type: String, trim: true, default: '' },
    branchSem: { type: String, trim: true, default: '' },
    rolePreference: { type: String, trim: true, default: 'Technical / Core' },
    skills: { type: String, trim: true, default: '' },
    status: {
      type: String,
      enum: ['pending', 'accepted', 'rejected'],
      default: 'pending',
    },
  },
  { timestamps: true }
);

const clubSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    branch: { type: String, trim: true, default: 'Electronics & Communication (ECE)' },
    clubIncharge: { type: String, trim: true, default: '' },
    facultyManager: { type: String, trim: true, default: '' },
    vision: { type: String, trim: true, default: '' },
    description: { type: String, trim: true, default: '' },
    meetingTime: { type: String, trim: true, default: '' },
    recruiting: { type: Boolean, default: true },
    recruitmentNote: { type: String, trim: true, default: 'Open for applications' },
    upcomingEvents: [clubEventSchema],
    applications: [clubApplicationSchema],
    members: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true }
);

export const Club = mongoose.model('Club', clubSchema);
