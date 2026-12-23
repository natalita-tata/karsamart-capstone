import { Router } from 'express';
import {
  registerUser,
  registerAdmin,
  loginUser,
  loginAdmin,
  logout,
  getMe,
  updateProfile,
  changePassword,
} from '../controllers/authController.js';
import { authenticate } from '../middleware/auth.js';
import { authLimiter, adminRegisterLimiter } from '../middleware/rateLimit.js';

const router = Router();

router.post('/register', authLimiter, registerUser);
router.post('/login', authLimiter, loginUser);
router.post('/admin/register', adminRegisterLimiter, registerAdmin);
router.post('/admin/login', authLimiter, loginAdmin);
router.post('/logout', authenticate, logout);
router.get('/me', authenticate, getMe);
router.put('/profile', authenticate, updateProfile);
router.put('/password', authenticate, changePassword);

export default router;
