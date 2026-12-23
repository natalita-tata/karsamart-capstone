export function calcDiscountedUnitPrice(price, discount) {
  const basePrice = Math.max(0, Number(price) || 0);
  const pct = Math.min(Math.max(Number(discount) || 0, 0), 90);
  return Math.round(basePrice * (1 - pct / 100));
}

export function calcShippingFee(subtotalAfterDiscount, settings = {}) {
  const flatFee = Number.isFinite(Number(settings.flatShippingFee)) ? Number(settings.flatShippingFee) : 12000;
  const freeThreshold = Number.isFinite(Number(settings.freeShippingThreshold))
    ? Number(settings.freeShippingThreshold)
    : 150000;
  if (subtotalAfterDiscount <= 0) return 0;
  return subtotalAfterDiscount >= freeThreshold ? 0 : flatFee;
}

export function calcCouponDiscount(coupon, subtotalAfterDiscount) {
  if (!coupon || !coupon.isActive) return 0;
  if (new Date(coupon.expiresAt).getTime() < Date.now()) return 0;
  if (coupon.usedCount >= coupon.usageLimit) return 0;
  if (subtotalAfterDiscount < (Number(coupon.minPurchase) || 0)) return 0;

  let discount = 0;
  if (coupon.discountType === 'percent') {
    discount = Math.round((subtotalAfterDiscount * Number(coupon.discountValue)) / 100);
    if (coupon.maxDiscount > 0) {
      discount = Math.min(discount, Number(coupon.maxDiscount));
    }
  } else {
    discount = Math.round(Number(coupon.discountValue));
  }
  return Math.min(Math.max(0, discount), subtotalAfterDiscount);
}

export function formatIsoDate(date = new Date()) {
  return date.toISOString().slice(0, 10);
}

export function addDaysIso(days, from = new Date()) {
  const next = new Date(from);
  next.setDate(next.getDate() + days);
  return formatIsoDate(next);
}

export function generateOrderCode() {
  const datePart = formatIsoDate(new Date()).replace(/-/g, '');
  const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `KM-${datePart}-${rand}`;
}

export function generateTrackingNumber() {
  const num = Math.floor(1000000000 + Math.random() * 9000000000);
  return `KMJ${num}ID`;
}
