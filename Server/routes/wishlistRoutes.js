import { Router } from 'express';
import { getWishlist, toggleWishlist, removeWishlist } from '../controllers/wishlistController.js';
import { authenticate, requireRole } from '../middleware/auth.js';

const router = Router();

router.use(authenticate, requireRole('customer'));
router.get('/', getWishlist);
router.post('/:productId', toggleWishlist);
router.delete('/:productId', removeWishlist);

export default router;
