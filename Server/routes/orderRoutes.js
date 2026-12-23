import { Router } from 'express';
import {
  checkout,
  getMyOrders,
  getOrderById,
  confirmOrderPayment,
  cancelMyOrder,
} from '../controllers/orderController.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import { checkoutLimiter } from '../middleware/rateLimit.js';

const router = Router();

router.use(authenticate);
router.post('/checkout', requireRole('customer'), checkoutLimiter, checkout);
router.get('/my', requireRole('customer'), getMyOrders);
router.get('/:id', getOrderById);
router.patch('/:id/confirm-payment', requireRole('customer'), confirmOrderPayment);
router.patch('/:id/cancel', requireRole('customer'), cancelMyOrder);

export default router;
