import { Router } from 'express';
import { getAnalytics, getChannelEffectiveness } from '../controllers/analyticsController.js';
import { authenticate, authorize, attachUser } from '../../../middleware/auth.js';

const router = Router();

router.use(authenticate, attachUser);

router.get('/', authorize('admin'), getAnalytics);
router.get('/channel-effectiveness', authorize('admin', 'teacher'), getChannelEffectiveness);

export default router;
