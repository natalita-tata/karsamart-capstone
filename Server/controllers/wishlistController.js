import { Wishlist } from '../models/Wishlist.js';
import { Product } from '../models/Product.js';
import { AppError, asyncHandler } from '../utils/errors.js';

export const getWishlist = asyncHandler(async (req, res) => {
  const userId = String(req.user._id);
  const rows = await Wishlist.find({ userId }).sort({ createdAt: -1 }).populate('productId');
  const items = rows
    .filter((r) => r.productId && r.productId.isActive)
    .map((r) => ({
      _id: r._id,
      product: r.productId,
      addedAt: r.createdAt,
    }));
  return res.json({ success: true, items, productIds: items.map((i) => String(i.product._id)) });
});

export const toggleWishlist = asyncHandler(async (req, res) => {
  const userId = String(req.user._id);
  const productId = req.params.productId;

  const product = await Product.findById(productId);
  if (!product || !product.isActive) {
    throw new AppError('Produk tidak ditemukan.', 404, 'PRODUCT_NOT_FOUND');
  }

  const existing = await Wishlist.findOne({ userId, productId: product._id });
  if (existing) {
    await Wishlist.deleteOne({ _id: existing._id });
    return res.json({
      success: true,
      saved: false,
      message: 'Produk dihapus dari daftar favorit.',
    });
  }

  await Wishlist.create({ userId, productId: product._id });
  return res.status(201).json({
    success: true,
    saved: true,
    message: 'Produk disimpan ke daftar favorit.',
  });
});

export const removeWishlist = asyncHandler(async (req, res) => {
  const userId = String(req.user._id);
  await Wishlist.deleteOne({ userId, productId: req.params.productId });
  return res.json({
    success: true,
    saved: false,
    message: 'Produk dihapus dari daftar favorit.',
  });
});
