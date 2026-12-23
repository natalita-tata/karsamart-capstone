import { Coupon } from '../models/Coupon.js';
import { calcCouponDiscount } from '../utils/pricing.js';
import { AppError, asyncHandler } from '../utils/errors.js';

export const getAvailableCoupons = asyncHandler(async (_req, res) => {
  const coupons = await Coupon.find({
    isActive: true,
    expiresAt: { $gt: new Date() },
    $expr: { $lt: ['$usedCount', '$usageLimit'] },
  })
    .sort({ discountValue: -1 })
    .select('code title description discountType discountValue maxDiscount minPurchase expiresAt');

  return res.json({ success: true, coupons });
});

export const validateCoupon = asyncHandler(async (req, res) => {
  const code = String(req.body.code || '').trim().toUpperCase();
  const subtotal = Math.max(0, Number(req.body.subtotal) || 0);

  if (!code) {
    throw new AppError('Masukkan kode voucher terlebih dahulu.', 400, 'VALIDATION_ERROR');
  }

  const coupon = await Coupon.findOne({ code, isActive: true });
  if (!coupon) {
    throw new AppError('Kode voucher tidak ditemukan atau sudah tidak aktif.', 404, 'INVALID_COUPON');
  }
  if (new Date(coupon.expiresAt).getTime() < Date.now()) {
    throw new AppError('Kode voucher sudah kedaluwarsa.', 400, 'COUPON_EXPIRED');
  }
  if (coupon.usedCount >= coupon.usageLimit) {
    throw new AppError('Kuota penggunaan kode voucher sudah habis.', 400, 'COUPON_EXHAUSTED');
  }
  if (subtotal < coupon.minPurchase) {
    throw new AppError(
      `Minimal belanja Rp ${coupon.minPurchase.toLocaleString('id-ID')} untuk menggunakan voucher ini.`,
      400,
      'COUPON_MIN_NOT_MET'
    );
  }

  const discountAmount = calcCouponDiscount(coupon, subtotal);
  return res.json({
    success: true,
    message: `Voucher ${coupon.code} berhasil diterapkan.`,
    coupon: {
      code: coupon.code,
      title: coupon.title,
      discountType: coupon.discountType,
      discountValue: coupon.discountValue,
      maxDiscount: coupon.maxDiscount,
      minPurchase: coupon.minPurchase,
    },
    discountAmount,
  });
});
