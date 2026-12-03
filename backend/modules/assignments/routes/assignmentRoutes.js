import { Router } from 'express';
import { getAssignments, createAssignment, submitAssignment } from '../controllers/assignmentController.js';
import { authenticate, authorize, attachUser } from '../../../middleware/auth.js';

const router = Router();

router.use(authenticate, attachUser);

router.get('/', getAssignments);
router.post('/', authorize('admin', 'teacher'), createAssignment);
router.post('/:id/submit', authorize('student'), submitAssignment);

export default router;
