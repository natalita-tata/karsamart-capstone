import { Router } from 'express';
import {
  getProducts,
  getRecommendedProducts,
  getProductById,
} from '../controllers/productController.js';
import { getProductReviews, createOrUpdateReview } from '../controllers/reviewController.js';
import { authenticate, requireRole } from '../middleware/auth.js';

const router = Router();

router.get('/', getProducts);
router.get('/recommended', getRecommendedProducts);
router.get('/:id', getProductById);
router.get('/:id/reviews', getProductReviews);
router.post('/:id/reviews', authenticate, requireRole('customer'), createOrUpdateReview);

export default router;
