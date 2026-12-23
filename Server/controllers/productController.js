import { Product } from '../models/Product.js';
import { Admin } from '../models/Admin.js';
import { escapeRegex } from '../utils/sanitize.js';
import { AppError, asyncHandler } from '../utils/errors.js';

export const getStoreConfig = asyncHandler(async (_req, res) => {
  let config = await Admin.findOne().lean();
  if (!config) {
    config = {
      banner: '',
      categories: [],
      banners: [],
      categoryMeta: [],
      storeSettings: {
        storeName: 'KarsaMart',
        tagline: 'Belanja Cerdas, Satu Destinasi',
        flatShippingFee: 15000,
        freeShippingThreshold: 250000,
        supportEmail: 'bantuan@karsamart.id',
        supportPhone: '+62 21 5088 2026',
      },
    };
  }
  return res.json({ success: true, config });
});

export const getProducts = asyncHandler(async (req, res) => {
  const {
    search = '',
    category = '',
    gender = '',
    minPrice,
    maxPrice,
    minDiscount,
    sort = 'popular',
    featured,
    inStock,
    page = 1,
    limit = 16,
  } = req.query;

  const filter = { isActive: true };

  if (search && String(search).trim()) {
    const safeRegex = new RegExp(escapeRegex(String(search).trim()), 'i');
    filter.$or = [{ title: safeRegex }, { description: safeRegex }, { brand: safeRegex }, { category: safeRegex }, { tags: safeRegex }];
  }

  if (category && String(category).trim()) {
    const categories = String(category)
      .split(',')
      .map((c) => c.trim())
      .filter(Boolean);
    if (categories.length === 1) {
      filter.category = new RegExp(`^${escapeRegex(categories[0])}$`, 'i');
    } else if (categories.length > 1) {
      filter.category = { $in: categories.map((c) => new RegExp(`^${escapeRegex(c)}$`, 'i')) };
    }
  }

  if (gender && String(gender).trim()) {
    const genders = String(gender)
      .split(',')
      .map((g) => g.trim())
      .filter(Boolean);
    if (genders.length > 0) {
      filter.gender = { $in: genders };
    }
  }

  if (minPrice !== undefined && minPrice !== '') {
    const val = Number(minPrice);
    if (Number.isFinite(val) && val >= 0) {
      filter.price = { ...(filter.price || {}), $gte: val };
    }
  }
  if (maxPrice !== undefined && maxPrice !== '') {
    const val = Number(maxPrice);
    if (Number.isFinite(val) && val >= 0) {
      filter.price = { ...(filter.price || {}), $lte: val };
    }
  }

  if (minDiscount !== undefined && minDiscount !== '') {
    const val = Number(minDiscount);
    if (Number.isFinite(val) && val > 0) {
      filter.discount = { $gte: val };
    }
  }

  if (featured === 'true') {
    filter.isFeatured = true;
  }
  if (inStock === 'true') {
    filter.stock = { $gt: 0 };
  }

  let sortObj = { soldCount: -1, ratingAvg: -1 };
  switch (sort) {
    case 'price_asc':
      sortObj = { price: 1 };
      break;
    case 'price_desc':
      sortObj = { price: -1 };
      break;
    case 'discount':
      sortObj = { discount: -1, soldCount: -1 };
      break;
    case 'newest':
      sortObj = { createdAt: -1 };
      break;
    case 'rating':
      sortObj = { ratingAvg: -1, reviewCount: -1 };
      break;
    default:
      sortObj = { soldCount: -1, ratingAvg: -1 };
  }

  const pageNum = Math.max(1, Number.parseInt(page, 10) || 1);
  const limitNum = Math.min(48, Math.max(1, Number.parseInt(limit, 10) || 16));
  const skip = (pageNum - 1) * limitNum;

  const [items, total, facets] = await Promise.all([
    Product.find(filter).sort(sortObj).skip(skip).limit(limitNum),
    Product.countDocuments(filter),
    Product.aggregate([
      { $match: { isActive: true } },
      {
        $group: {
          _id: null,
          categories: { $addToSet: '$category' },
          genders: { $addToSet: '$gender' },
          minPrice: { $min: '$price' },
          maxPrice: { $max: '$price' },
        },
      },
    ]),
  ]);

  return res.json({
    success: true,
    products: items,
    pagination: {
      page: pageNum,
      limit: limitNum,
      total,
      totalPages: Math.max(1, Math.ceil(total / limitNum)),
    },
    facets: facets[0] || { categories: [], genders: [], minPrice: 0, maxPrice: 0 },
  });
});

export const getRecommendedProducts = asyncHandler(async (req, res) => {
  const limit = Math.min(16, Math.max(1, Number.parseInt(req.query.limit, 10) || 8));
  const category = String(req.query.category || '').trim();
  const maxBudget = Number(req.query.maxBudget);

  const filter = { isActive: true, stock: { $gt: 0 } };
  if (category) {
    filter.category = new RegExp(`^${escapeRegex(category)}$`, 'i');
  }
  if (Number.isFinite(maxBudget) && maxBudget > 0) {
    filter.price = { $lte: maxBudget };
  }

  let items = await Product.find(filter)
    .sort({ isFeatured: -1, ratingAvg: -1, soldCount: -1 })
    .limit(limit);

  if (items.length < 4 && category) {
    const excludeIds = items.map((i) => i._id);
    const extra = await Product.find({ isActive: true, stock: { $gt: 0 }, _id: { $nin: excludeIds } })
      .sort({ isFeatured: -1, soldCount: -1 })
      .limit(limit - items.length);
    items = [...items, ...extra];
  }

  return res.json({
    success: true,
    products: items,
  });
});

export const getProductById = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product || !product.isActive) {
    throw new AppError('Produk tidak ditemukan.', 404, 'PRODUCT_NOT_FOUND');
  }

  const related = await Product.find({
    _id: { $ne: product._id },
    category: product.category,
    isActive: true,
  })
    .sort({ soldCount: -1, ratingAvg: -1 })
    .limit(4);

  return res.json({
    success: true,
    product,
    related,
  });
});
