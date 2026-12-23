import mongoose from 'mongoose';
import { Review } from '../models/Review.js';
import { Product } from '../models/Product.js';
import { Orders } from '../models/Orders.js';
import { AppError, asyncHandler } from '../utils/errors.js';

async function recomputeProductRating(productId) {
  const stats = await Review.aggregate([
    { $match: { productId: new mongoose.Types.ObjectId(productId) } },
    {
      $group: {
        _id: '$productId',
        avg: { $avg: '$rating' },
        count: { $sum: 1 },
      },
    },
  ]);

  if (stats.length > 0) {
    await Product.updateOne(
      { _id: productId },
      { ratingAvg: Number(stats[0].avg.toFixed(1)), reviewCount: stats[0].count }
    );
  } else {
    await Product.updateOne({ _id: productId }, { ratingAvg: 0, reviewCount: 0 });
  }
}

export const getProductReviews = asyncHandler(async (req, res) => {
  const productId = req.params.id;
  if (!mongoose.isValidObjectId(productId)) {
    throw new AppError('ID produk tidak valid.', 400, 'INVALID_ID');
  }

  const [reviews, breakdown] = await Promise.all([
    Review.find({ productId }).sort({ createdAt: -1 }).limit(50),
    Review.aggregate([
      { $match: { productId: new mongoose.Types.ObjectId(productId) } },
      { $group: { _id: '$rating', count: { $sum: 1 } } },
    ]),
  ]);

  const counts = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  for (const row of breakdown) {
    counts[row._id] = row.count;
  }

  return res.json({
    success: true,
    reviews,
    breakdown: counts,
    total: reviews.length,
  });
});

export const createOrUpdateReview = asyncHandler(async (req, res) => {
  const productId = req.params.id;
  const userId = String(req.user._id);
  const rating = Number.parseInt(req.body.rating, 10);
  const comment = String(req.body.comment || '').trim();

  if (!Number.isFinite(rating) || rating < 1 || rating > 5) {
    throw new AppError('Rating harus berada di antara 1 sampai 5 bintang.', 400, 'VALIDATION_ERROR');
  }
  if (comment.length < 5 || comment.length > 1000) {
    throw new AppError('Ulasan minimal 5 karakter dan maksimal 1000 karakter.', 400, 'VALIDATION_ERROR');
  }

  const product = await Product.findById(productId);
  if (!product || !product.isActive) {
    throw new AppError('Produk tidak ditemukan.', 404, 'PRODUCT_NOT_FOUND');
  }

  // Pastikan pengguna memiliki pesanan produk ini yang sudah diterima (delivered)
  const deliveredOrder = await Orders.findOne({
    userId,
    productId: product._id,
    orderStatus: 'delivered',
  }).sort({ createdAt: -1 });

  if (!deliveredOrder) {
    throw new AppError(
      'Ulasan hanya dapat dikirim setelah pesanan produk ini berstatus selesai diterima.',
      403,
      'NOT_VERIFIED_BUYER'
    );
  }

  const review = await Review.findOneAndUpdate(
    { productId: product._id, userId },
    {
      $set: {
        userName: req.user.username,
        orderId: deliveredOrder._id,
        rating,
        comment,
        verifiedPurchase: true,
      },
    },
    { upsert: true, new: true }
  );

  await recomputeProductRating(product._id);

  return res.status(201).json({
    success: true,
    message: 'Terima kasih atas ulasan Anda.',
    review,
  });
});
