import { Router } from 'express';
import { login, register, forgotPassword, getMe, updateMe, changePassword } from '../controllers/authController.js';
import { authenticate, attachUser } from '../../../middleware/auth.js';

const router = Router();

router.post('/register', register);
router.post('/login', login);
router.post('/forgot-password', forgotPassword);
router.get('/me', authenticate, attachUser, getMe);
router.patch('/me', authenticate, attachUser, updateMe);
router.patch('/password', authenticate, attachUser, changePassword);

export default router;
