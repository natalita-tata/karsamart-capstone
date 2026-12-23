import { Router } from 'express';
import {
  getDashboardStats,
  getAnalytics,
  listUsers,
  toggleUserStatus,
  listAdminProducts,
  createProduct,
  updateProduct,
  deleteProduct,
  listAdminOrders,
  updateOrderStatus,
  exportOrdersCsv,
  updateStoreConfig,
  listCoupons,
  createCoupon,
  updateCoupon,
  deleteCoupon,
  listAuditLogs,
} from '../controllers/adminController.js';
import { authenticate, requireRole } from '../middleware/auth.js';

const router = Router();

router.use(authenticate, requireRole('admin'));

router.get('/dashboard', getDashboardStats);
router.get('/analytics', getAnalytics);

router.get('/users', listUsers);
router.patch('/users/:id/status', toggleUserStatus);

router.get('/products', listAdminProducts);
router.post('/products', createProduct);
router.put('/products/:id', updateProduct);
router.delete('/products/:id', deleteProduct);

router.get('/orders', listAdminOrders);
router.get('/orders/export', exportOrdersCsv);
router.patch('/orders/:id/status', updateOrderStatus);

router.put('/config', updateStoreConfig);

router.get('/coupons', listCoupons);
router.post('/coupons', createCoupon);
router.put('/coupons/:id', updateCoupon);
router.delete('/coupons/:id', deleteCoupon);

router.get('/audit-logs', listAuditLogs);

export default router;
