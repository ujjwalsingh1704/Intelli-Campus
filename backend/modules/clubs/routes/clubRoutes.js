import { Router } from 'express';
import { getClubs, createClub, joinClub, deleteClub } from '../controllers/clubController.js';
import { authenticate, authorize, attachUser } from '../../../middleware/auth.js';

const router = Router();

router.use(authenticate, attachUser);

router.get('/', getClubs);
router.post('/', authorize('admin', 'teacher'), createClub);
router.post('/:id/join', joinClub);
router.delete('/:id', deleteClub);

export default router;
