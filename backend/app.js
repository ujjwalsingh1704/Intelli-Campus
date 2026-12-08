import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import { requireDb } from './middleware/requireDb.js';

import authRoutes from './modules/auth/routes/authRoutes.js';
import adminRoutes from './modules/admin/routes/adminRoutes.js';
import teacherRoutes from './modules/teacher/routes/teacherRoutes.js';
import studentRoutes from './modules/student/routes/studentRoutes.js';
import departmentRoutes from './modules/admin/routes/departmentRoutes.js';
import eventRoutes from './modules/events/routes/eventRoutes.js';
import notificationRoutes from './modules/notifications/routes/notificationRoutes.js';
import voiceRoutes from './modules/voice-agent/routes/voiceRoutes.js';
import analyticsRoutes from './modules/analytics/routes/analyticsRoutes.js';
import aiCallingRoutes from './modules/ai-calling/routes/aiCallingRoutes.js';
import clubRoutes from './modules/clubs/routes/clubRoutes.js';
import assignmentRoutes from './modules/assignments/routes/assignmentRoutes.js';
import predictiveRiskRoutes from './modules/voice-agent/routes/predictiveRiskRoutes.js';
import courseRoutes from './modules/courses/routes/courseRoutes.js';
import attendanceRoutes from './modules/attendance/routes/attendanceRoutes.js';
import academicRoutes from './modules/academics/routes/academicRoutes.js';
import timetableRoutes from './modules/timetables/routes/timetableRoutes.js';

const app = express();
const api = express.Router();

app.use(
  cors({
    origin: ['http://localhost:5173', 'http://localhost:5174'],
    credentials: true,
  })
);
app.use(express.json());

api.get('/health', (_, res) =>
  res.json({
    status: 'ok',
    database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
  })
);

api.use(requireDb);

api.use('/auth', authRoutes);
api.use('/admin/analytics', analyticsRoutes);
api.use('/admin', adminRoutes);
api.use('/teacher', teacherRoutes);
api.use('/student', studentRoutes);
api.use('/departments', departmentRoutes);
api.use('/events', eventRoutes);
api.use('/notifications', notificationRoutes);
api.use('/voice', voiceRoutes);
api.use('/voice-agent', predictiveRiskRoutes);
api.use('/ai-calling', aiCallingRoutes);
api.use('/clubs', clubRoutes);
api.use('/assignments', assignmentRoutes);
api.use('/courses', courseRoutes);
api.use('/attendance', attendanceRoutes);
api.use('/academics', academicRoutes);
api.use('/timetables', timetableRoutes);

app.use('/api', api);

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ message: 'Internal server error' });
});

export default app;
