import { Router } from 'express';
import multer from 'multer';
import {
  getAssignments,
  createAssignment,
  submitAssignment,
  getAssignmentSubmissions,
  getSubmissionFile,
  gradeSubmission,
} from '../controllers/assignmentController.js';
import { authenticate, authorize, attachUser } from '../../../middleware/auth.js';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 15 * 1024 * 1024 },
});

const router = Router();

router.use(authenticate, attachUser);

router.get('/', getAssignments);
router.post('/', authorize('admin', 'teacher'), createAssignment);
router.get('/:id/submissions', authorize('admin', 'teacher'), getAssignmentSubmissions);
router.get('/:id/submissions/:submissionId/file', getSubmissionFile);
router.patch('/:id/submissions/:submissionId', authorize('admin', 'teacher'), gradeSubmission);
router.post('/:id/submit', authorize('student'), upload.single('file'), submitAssignment);

export default router;
