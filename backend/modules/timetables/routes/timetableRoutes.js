import { Router } from 'express';
import multer from 'multer';
import { authenticate, authorize } from '../../../middleware/auth.js';
import {
  getTimetables,
  uploadTimetable,
  downloadTimetableDocument,
  deleteTimetable,
} from '../controllers/timetableController.js';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 15 * 1024 * 1024 },
});

const router = Router();

router.use(authenticate);

router.get('/', getTimetables);
router.get('/:id/document', downloadTimetableDocument);
router.post('/', authorize('admin'), upload.single('document'), uploadTimetable);
router.delete('/:id', authorize('admin'), deleteTimetable);

export default router;
