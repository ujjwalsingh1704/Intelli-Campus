import { Router } from 'express';
import {
  createCampaign,
  getCampaigns,
  getCampaignDetails,
  makeTestCall,
  syncCallLogs,
  handleWebhook
} from '../controllers/aiCallingController.js';
import { authenticate, authorize, attachUser } from '../../../middleware/auth.js';

const router = Router();

// Webhook endpoint does not need token authentication (called by OmniDimension)
router.post('/webhook', handleWebhook);

// Protected routes require authentication and user attachment
router.use(authenticate, attachUser);

router.post('/campaign', authorize('admin', 'teacher'), createCampaign);
router.get('/campaigns', authorize('admin', 'teacher'), getCampaigns);
router.get('/campaigns/:id', authorize('admin', 'teacher'), getCampaignDetails);
router.post('/call', authorize('admin', 'teacher'), makeTestCall);
router.post('/sync', authorize('admin', 'teacher'), syncCallLogs);

export default router;
