import { Router } from 'express';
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
  sendNudge,
} from '../controllers/eventController.js';
import { authenticate, authorize, attachUser } from '../../../middleware/auth.js';

const router = Router();

router.use(authenticate, attachUser);

router.get('/', getEvents);
router.get('/unanswered-calls', authorize('admin', 'teacher'), getUnansweredCalls);
router.post('/check-clash', authorize('admin', 'teacher'), checkEventClash);
router.post('/nudge', authorize('admin', 'teacher'), sendNudge);
router.post('/', authorize('admin', 'teacher'), createEvent);
router.post('/:id/trigger-calls', authorize('admin', 'teacher'), triggerEventCallsNow);
router.get('/:id/calendar.ics', getEventCalendarIcs);
router.patch('/:id/engagement', updateEngagement);
router.delete('/:id', authorize('admin', 'teacher'), deleteEvent);
router.post('/:id/register', authorize('student'), registerForEvent);

export default router;
