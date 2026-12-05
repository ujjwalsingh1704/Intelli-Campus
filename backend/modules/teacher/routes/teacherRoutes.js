import { Router } from 'express';
import { getDashboard, getStudents, checkClassReminders } from '../controllers/teacherController.js';
import { authenticate, authorize, attachUser } from '../../../middleware/auth.js';

const router = Router();

router.use(authenticate, authorize('teacher'), attachUser);

router.get('/dashboard', getDashboard);
router.get('/students', getStudents);
router.post('/check-class-reminders', checkClassReminders);

export default router;
