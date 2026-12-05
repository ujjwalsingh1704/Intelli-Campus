import { Router } from 'express';
import {
  getAssignments,
  createAssignment,
  submitAssignment,
  getAssignmentSubmissions,
  gradeSubmission,
} from '../controllers/assignmentController.js';
import { authenticate, authorize, attachUser } from '../../../middleware/auth.js';

const router = Router();

router.use(authenticate, attachUser);

router.get('/', getAssignments);
router.post('/', authorize('admin', 'teacher'), createAssignment);
router.get('/:id/submissions', authorize('admin', 'teacher'), getAssignmentSubmissions);
router.patch('/:id/submissions/:submissionId', authorize('admin', 'teacher'), gradeSubmission);
router.post('/:id/submit', authorize('student'), submitAssignment);

export default router;
