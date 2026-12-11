import { Router } from 'express';
import {
  getClubs,
  createClub,
  addClubEvent,
  updateRecruitment,
  applyToClub,
  updateApplicationStatus,
  joinClub,
  deleteClub,
} from '../controllers/clubController.js';
import { authenticate, authorize, attachUser } from '../../../middleware/auth.js';

const router = Router();

router.use(authenticate, attachUser);

router.get('/', getClubs);
router.post('/', authorize('admin', 'teacher'), createClub);
router.post('/:id/events', authorize('admin', 'teacher'), addClubEvent);
router.patch('/:id/recruitment', authorize('admin', 'teacher'), updateRecruitment);
router.post('/:id/apply', authorize('student'), applyToClub);
router.patch('/:id/applications/:appId', authorize('admin', 'teacher'), updateApplicationStatus);
router.post('/:id/join', joinClub);
router.delete('/:id', deleteClub);

export default router;
