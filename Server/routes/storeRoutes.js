import { Router } from 'express';
import { getStoreConfig } from '../controllers/productController.js';

const router = Router();
router.get('/config', getStoreConfig);

export default router;
