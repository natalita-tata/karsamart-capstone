import { Router } from 'express';
import { getAvailableCoupons, validateCoupon } from '../controllers/couponController.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();

router.get('/available', getAvailableCoupons);
router.post('/validate', authenticate, validateCoupon);

export default router;
