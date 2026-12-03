import { Router } from 'express';
import { getDashboard, getUsers, updateUserStatus, createUser, getUserById } from '../controllers/adminController.js';
import { authenticate, authorize, attachUser } from '../../../middleware/auth.js';

const router = Router();

router.use(authenticate, authorize('admin'), attachUser);

router.use((req, res, next) => {
  console.log(`\n--- [Admin Request] ${req.method} ${req.originalUrl} ---`);
  console.log('Query:', req.query);
  console.log('Headers:', req.headers.authorization ? 'Bearer Present' : 'No Token');
  const originalJson = res.json;
  res.json = function(data) {
    console.log(`--- [Admin Response] Status: ${res.statusCode} ---`);
    if (Array.isArray(data)) {
      console.log(`Body count: ${data.length} users`);
      if (data.length > 0) {
        console.log('Sample user structure:', JSON.stringify(data[0], null, 2));
      }
    } else {
      console.log('Body:', JSON.stringify(data, null, 2));
    }
    return originalJson.apply(this, arguments);
  };
  next();
});

router.get('/dashboard', getDashboard);
router.get('/users', getUsers);
router.post('/users', createUser);
router.get('/users/:id', getUserById);
router.patch('/users/:id/status', updateUserStatus);

export default router;
