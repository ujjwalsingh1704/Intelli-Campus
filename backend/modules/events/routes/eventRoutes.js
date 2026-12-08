import { Router } from 'express';
import multer from 'multer';
import {
  getEvents,
  createEvent,
  checkEventClash,
  deleteEvent,
  registerForEvent,
  getUnansweredCalls,
  triggerEventCallsNow,
  getEventCalendarIcs,
  updateEngagement,
  trackEmailOpen,
  trackCalendarAccept,
  sendNudge,
  parseEventDocument,
  downloadEventDocument,
} from '../controllers/eventController.js';
import { authenticate, authorize, attachUser } from '../../../middleware/auth.js';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
});

const router = Router();

// Public tracking endpoints for Gmail email opens & calendar invite acceptance
router.get('/:id/track/email', trackEmailOpen);
router.get('/:id/track/calendar', trackCalendarAccept);

router.use(authenticate, attachUser);

router.get('/', getEvents);
router.get('/unanswered-calls', authorize('admin', 'teacher'), getUnansweredCalls);
router.post('/check-clash', authorize('admin', 'teacher'), checkEventClash);
router.post('/parse-document', authorize('admin', 'teacher'), upload.single('document'), parseEventDocument);
router.post('/nudge', authorize('admin', 'teacher'), sendNudge);
router.post('/', authorize('admin', 'teacher'), upload.single('document'), createEvent);
router.post('/:id/trigger-calls', authorize('admin', 'teacher'), triggerEventCallsNow);
router.get('/:id/calendar.ics', getEventCalendarIcs);
router.get('/:id/document', downloadEventDocument);
router.patch('/:id/engagement', updateEngagement);
router.delete('/:id', authorize('admin', 'teacher'), deleteEvent);
router.post('/:id/register', authorize('student'), registerForEvent);

export default router;
