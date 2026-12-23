import { User } from '../models/User.js';
import { Admin } from '../models/Admin.js';
import { Product } from '../models/Product.js';
import { Orders } from '../models/Orders.js';
import { Coupon } from '../models/Coupon.js';
import { AuditLog } from '../models/AuditLog.js';
import { isSafeUrl, escapeRegex } from '../utils/sanitize.js';
import { generateTrackingNumber } from '../utils/pricing.js';
import { AppError, asyncHandler } from '../utils/errors.js';
import { recordAudit } from '../utils/audit.js';

export const getDashboardStats = asyncHandler(async (_req, res) => {
  const [totalUsers, totalProducts, totalOrders, activeOrders, lowStockCount, revenueAgg, recentOrders, lowStockProducts] =
    await Promise.all([
      User.countDocuments({ usertype: 'customer' }),
      Product.countDocuments({ isActive: true }),
      Orders.countDocuments(),
      Orders.countDocuments({ orderStatus: { $in: ['order placed', 'in-transit'] } }),
      Product.countDocuments({ isActive: true, stock: { $lte: 5 } }),
      Orders.aggregate([
        { $match: { orderStatus: { $ne: 'cancelled' } } },
        {
          $group: {
            _id: null,
            totalRevenue: { $sum: '$totalAmount' },
            totalUnits: { $sum: '$quantity' },
          },
        },
      ]),
      Orders.find().sort({ createdAt: -1 }).limit(6),
      Product.find({ isActive: true, stock: { $lte: 5 } })
        .sort({ stock: 1 })
        .limit(6)
        .select('title category stock price mainImg'),
    ]);

  const revenue = revenueAgg[0]?.totalRevenue || 0;
  const unitsSold = revenueAgg[0]?.totalUnits || 0;

  return res.json({
    success: true,
    stats: {
      totalUsers,
      totalProducts,
      totalOrders,
      activeOrders,
      lowStockCount,
      totalRevenue: revenue,
      unitsSold,
    },
    recentOrders,
    lowStockProducts,
  });
});

export const getAnalytics = asyncHandler(async (req, res) => {
  const days = Math.min(30, Math.max(7, Number.parseInt(req.query.days, 10) || 14));
  const since = new Date();
  since.setDate(since.getDate() - (days - 1));
  since.setHours(0, 0, 0, 0);

  const [dailySales, byStatus, byCategory, topProducts] = await Promise.all([
    Orders.aggregate([
      { $match: { createdAt: { $gte: since }, orderStatus: { $ne: 'cancelled' } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          revenue: { $sum: '$totalAmount' },
          orders: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    Orders.aggregate([
      { $group: { _id: '$orderStatus', count: { $sum: 1 }, revenue: { $sum: '$totalAmount' } } },
    ]),
    Orders.aggregate([
      { $match: { orderStatus: { $ne: 'cancelled' } } },
      { $group: { _id: '$category', count: { $sum: '$quantity' }, revenue: { $sum: '$totalAmount' } } },
      { $sort: { revenue: -1 } },
    ]),
    Product.find({ isActive: true })
      .sort({ soldCount: -1, ratingAvg: -1 })
      .limit(6)
      .select('title category price discount soldCount stock ratingAvg mainImg'),
  ]);

  const dailyMap = new Map(dailySales.map((d) => [d._id, d]));
  const timeline = [];
  for (let i = 0; i < days; i++) {
    const dt = new Date(since);
    dt.setDate(since.getDate() + i);
    const key = dt.toISOString().slice(0, 10);
    const hit = dailyMap.get(key);
    timeline.push({
      date: key,
      label: `${dt.getDate()}/${dt.getMonth() + 1}`,
      revenue: hit?.revenue || 0,
      orders: hit?.orders || 0,
    });
  }

  return res.json({
    success: true,
    timeline,
    byStatus,
    byCategory,
    topProducts,
  });
});

// Users management
export const listUsers = asyncHandler(async (req, res) => {
  const search = String(req.query.search || '').trim();
  const filter = {};
  if (search) {
    const re = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ username: re }, { email: re }];
  }
  const users = await User.find(filter).sort({ createdAt: -1 });
  const orderCounts = await Orders.aggregate([
    { $group: { _id: '$userId', count: { $sum: 1 }, spent: { $sum: { $cond: [{ $ne: ['$orderStatus', 'cancelled'] }, '$totalAmount', 0] } } } },
  ]);
  const map = new Map(orderCounts.map((o) => [String(o._id), o]));

  const data = users.map((u) => {
    const stats = map.get(String(u._id)) || { count: 0, spent: 0 };
    return {
      ...u.toJSON(),
      orderCount: stats.count,
      totalSpent: stats.spent,
    };
  });

  return res.json({ success: true, users: data });
});

export const toggleUserStatus = asyncHandler(async (req, res) => {
  const target = await User.findById(req.params.id);
  if (!target) {
    throw new AppError('Pengguna tidak ditemukan.', 404, 'USER_NOT_FOUND');
  }
  if (String(target._id) === String(req.user._id)) {
    throw new AppError('Anda tidak dapat menonaktifkan akun Anda sendiri.', 400, 'SELF_ACTION');
  }
  target.isActive = typeof req.body.isActive === 'boolean' ? req.body.isActive : !target.isActive;
  await target.save();

  await recordAudit({
    req,
    action: target.isActive ? 'USER_ACTIVATED' : 'USER_DISABLED',
    targetType: 'User',
    targetId: target._id,
    details: target.email,
  });

  return res.json({
    success: true,
    message: target.isActive ? 'Akun berhasil diaktifkan kembali.' : 'Akun berhasil dinonaktifkan.',
    user: target.toJSON(),
  });
});

// Product management
export const listAdminProducts = asyncHandler(async (req, res) => {
  const search = String(req.query.search || '').trim();
  const category = String(req.query.category || '').trim();
  const filter = {};
  if (search) {
    const re = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ title: re }, { brand: re }, { category: re }];
  }
  if (category) {
    filter.category = new RegExp(`^${escapeRegex(category)}$`, 'i');
  }
  const products = await Product.find(filter).sort({ createdAt: -1 });
  return res.json({ success: true, products });
});

function validateProductPayload(body, isUpdate = false) {
  const data = {};

  if (!isUpdate || body.title !== undefined) {
    const title = String(body.title || '').trim();
    if (title.length < 2) throw new AppError('Nama produk minimal 2 karakter.', 400, 'VALIDATION_ERROR');
    data.title = title;
  }
  if (!isUpdate || body.description !== undefined) {
    const desc = String(body.description || '').trim();
    if (desc.length < 10) throw new AppError('Deskripsi produk minimal 10 karakter.', 400, 'VALIDATION_ERROR');
    data.description = desc;
  }
  if (!isUpdate || body.mainImg !== undefined) {
    const url = String(body.mainImg || '').trim();
    if (!isSafeUrl(url)) throw new AppError('URL foto utama produk tidak valid.', 400, 'INVALID_URL');
    data.mainImg = url;
  }
  if (body.carousel !== undefined) {
    const raw = Array.isArray(body.carousel)
      ? body.carousel
      : String(body.carousel)
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);
    data.carousel = raw.filter(isSafeUrl).slice(0, 6);
  }
  if (body.sizes !== undefined) {
    const raw = Array.isArray(body.sizes)
      ? body.sizes
      : String(body.sizes)
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);
    data.sizes = raw.length > 0 ? raw : ['All Size'];
  }
  if (!isUpdate || body.category !== undefined) {
    const category = String(body.category || '').trim();
    if (!category) throw new AppError('Kategori produk wajib dipilih.', 400, 'VALIDATION_ERROR');
    data.category = category;
  }
  if (!isUpdate || body.gender !== undefined) {
    const gender = String(body.gender || 'Unisex').trim();
    if (!['Pria', 'Wanita', 'Unisex'].includes(gender)) {
      throw new AppError('Gender produk harus Pria, Wanita, atau Unisex.', 400, 'VALIDATION_ERROR');
    }
    data.gender = gender;
  }
  if (!isUpdate || body.price !== undefined) {
    const price = Number(body.price);
    if (!Number.isFinite(price) || price < 100) {
      throw new AppError('Harga produk minimal Rp 100.', 400, 'VALIDATION_ERROR');
    }
    data.price = Math.round(price);
  }
  if (body.discount !== undefined) {
    const discount = Number(body.discount);
    if (!Number.isFinite(discount) || discount < 0 || discount > 90) {
      throw new AppError('Diskon harus berada antara 0% sampai 90%.', 400, 'VALIDATION_ERROR');
    }
    data.discount = Math.round(discount);
  }
  if (body.stock !== undefined) {
    const stock = Number.parseInt(body.stock, 10);
    if (!Number.isFinite(stock) || stock < 0) {
      throw new AppError('Stok produk tidak boleh negatif.', 400, 'VALIDATION_ERROR');
    }
    data.stock = stock;
  }
  if (body.brand !== undefined) data.brand = String(body.brand).trim().slice(0, 60);
  if (body.isFeatured !== undefined) data.isFeatured = Boolean(body.isFeatured);
  if (body.isActive !== undefined) data.isActive = Boolean(body.isActive);
  if (body.tags !== undefined) {
    data.tags = Array.isArray(body.tags)
      ? body.tags.map((t) => String(t).trim()).filter(Boolean)
      : String(body.tags)
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean);
  }
  return data;
}

export const createProduct = asyncHandler(async (req, res) => {
  const payload = validateProductPayload(req.body, false);
  if (!payload.carousel || payload.carousel.length === 0) {
    payload.carousel = [payload.mainImg];
  }
  const product = await Product.create(payload);

  // Pastikan kategori tercatat pada dokumen Admin
  await Admin.updateOne({}, { $addToSet: { categories: product.category } });

  await recordAudit({
    req,
    action: 'PRODUCT_CREATED',
    targetType: 'Product',
    targetId: product._id,
    details: product.title,
  });

  return res.status(201).json({
    success: true,
    message: 'Produk baru berhasil ditambahkan.',
    product,
  });
});

export const updateProduct = asyncHandler(async (req, res) => {
  const payload = validateProductPayload(req.body, true);
  const product = await Product.findByIdAndUpdate(req.params.id, { $set: payload }, { new: true, runValidators: true });
  if (!product) {
    throw new AppError('Produk tidak ditemukan.', 404, 'PRODUCT_NOT_FOUND');
  }
  await recordAudit({
    req,
    action: 'PRODUCT_UPDATED',
    targetType: 'Product',
    targetId: product._id,
    details: product.title,
  });
  return res.json({
    success: true,
    message: 'Produk berhasil diperbarui.',
    product,
  });
});

export const deleteProduct = asyncHandler(async (req, res) => {
  const product = await Product.findByIdAndDelete(req.params.id);
  if (!product) {
    throw new AppError('Produk tidak ditemukan.', 404, 'PRODUCT_NOT_FOUND');
  }
  await recordAudit({
    req,
    action: 'PRODUCT_DELETED',
    targetType: 'Product',
    targetId: product._id,
    details: product.title,
  });
  return res.json({
    success: true,
    message: 'Produk berhasil dihapus.',
  });
});

// Orders management
export const listAdminOrders = asyncHandler(async (req, res) => {
  const status = String(req.query.status || '').trim();
  const search = String(req.query.search || '').trim();
  const filter = {};
  if (status && ['order placed', 'in-transit', 'delivered', 'cancelled'].includes(status)) {
    filter.orderStatus = status;
  }
  if (search) {
    const re = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ orderCode: re }, { title: re }, { name: re }, { email: re }, { trackingNumber: re }];
  }
  const orders = await Orders.find(filter).sort({ createdAt: -1 });
  return res.json({ success: true, orders });
});

export const updateOrderStatus = asyncHandler(async (req, res) => {
  const nextStatus = String(req.body.orderStatus || '').trim();
  const allowed = ['order placed', 'in-transit', 'delivered', 'cancelled'];
  if (!allowed.includes(nextStatus)) {
    throw new AppError('Status pesanan tidak valid.', 400, 'INVALID_STATUS');
  }

  const order = await Orders.findById(req.params.id);
  if (!order) {
    throw new AppError('Pesanan tidak ditemukan.', 404, 'ORDER_NOT_FOUND');
  }

  const prevStatus = order.orderStatus;
  order.orderStatus = nextStatus;

  if (nextStatus === 'in-transit' && !order.trackingNumber) {
    order.trackingNumber = String(req.body.trackingNumber || '').trim() || generateTrackingNumber();
  } else if (req.body.trackingNumber !== undefined) {
    order.trackingNumber = String(req.body.trackingNumber).trim();
  }

  if (nextStatus === 'delivered' && order.paymentStatus === 'unpaid') {
    order.paymentStatus = 'paid';
  }

  // Restock & refund otomatis jika dibatalkan admin
  if (nextStatus === 'cancelled' && prevStatus !== 'cancelled') {
    if (!order.restocked && order.productId) {
      await Product.updateOne(
        { _id: order.productId },
        { $inc: { stock: order.quantity, soldCount: -order.quantity } }
      );
      order.restocked = true;
    }
    if (order.paymentStatus === 'paid') {
      order.paymentStatus = 'refunded';
    }
  }

  const note =
    String(req.body.note || '').trim() ||
    `Status diubah dari "${prevStatus}" menjadi "${nextStatus}" oleh admin.`;

  order.statusHistory.push({
    status: nextStatus,
    note,
    updatedAt: new Date(),
  });

  await order.save();

  await recordAudit({
    req,
    action: 'ORDER_STATUS_UPDATED',
    targetType: 'Orders',
    targetId: order._id,
    details: `${order.orderCode}: ${prevStatus} -> ${nextStatus}`,
  });

  return res.json({
    success: true,
    message: 'Status pesanan berhasil diperbarui.',
    order,
  });
});

export const exportOrdersCsv = asyncHandler(async (_req, res) => {
  const orders = await Orders.find().sort({ createdAt: -1 }).lean();
  const escapeCsv = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;

  const headers = [
    'Kode Pesanan',
    'Tanggal',
    'Nama Penerima',
    'Email',
    'No HP',
    'Produk',
    'Kategori',
    'Ukuran',
    'Qty',
    'Harga Satuan',
    'Ongkir',
    'Diskon Voucher',
    'Total Bayar',
    'Metode Bayar',
    'Status Bayar',
    'Status Pesanan',
    'No Resi',
  ];

  const rows = orders.map((o) =>
    [
      o.orderCode || o._id,
      o.orderDate,
      o.name,
      o.email,
      o.mobile,
      o.title,
      o.category,
      o.size,
      o.quantity,
      o.price,
      o.shippingFee,
      o.couponDiscount,
      o.totalAmount,
      o.paymentMethod,
      o.paymentStatus,
      o.orderStatus,
      o.trackingNumber,
    ]
      .map(escapeCsv)
      .join(',')
  );

  const csv = [headers.map(escapeCsv).join(','), ...rows].join('\n');
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="karsamart-orders.csv"');
  return res.send(`\uFEFF${csv}`);
});

// Banner & categories config
export const updateStoreConfig = asyncHandler(async (req, res) => {
  let config = await Admin.findOne();
  if (!config) {
    config = new Admin({});
  }

  if (req.body.banner !== undefined) {
    const url = String(req.body.banner).trim();
    if (url && !isSafeUrl(url)) {
      throw new AppError('URL banner tidak valid.', 400, 'INVALID_URL');
    }
    config.banner = url;
    // Sinkronkan slide pertama hero bila banners array tidak ikut dikirim
    if (url && !Array.isArray(req.body.banners) && Array.isArray(config.banners) && config.banners.length > 0) {
      config.banners[0].imageUrl = url;
    }
  }

  if (Array.isArray(req.body.categories)) {
    config.categories = req.body.categories.map((c) => String(c).trim()).filter(Boolean);
  }

  if (Array.isArray(req.body.banners)) {
    config.banners = req.body.banners
      .filter((b) => b && isSafeUrl(String(b.imageUrl || '')))
      .map((b) => ({
        title: String(b.title || '').trim(),
        subtitle: String(b.subtitle || '').trim(),
        imageUrl: String(b.imageUrl).trim(),
        ctaLabel: String(b.ctaLabel || 'Belanja Sekarang').trim(),
        ctaLink: String(b.ctaLink || '/products').trim(),
        isActive: b.isActive !== false,
      }));
  }

  if (req.body.storeSettings && typeof req.body.storeSettings === 'object') {
    const s = req.body.storeSettings;
    config.storeSettings = {
      storeName: String(s.storeName || config.storeSettings?.storeName || 'KarsaMart').trim(),
      tagline: String(s.tagline || config.storeSettings?.tagline || '').trim(),
      flatShippingFee: Math.max(0, Number(s.flatShippingFee ?? config.storeSettings?.flatShippingFee ?? 15000)),
      freeShippingThreshold: Math.max(
        0,
        Number(s.freeShippingThreshold ?? config.storeSettings?.freeShippingThreshold ?? 250000)
      ),
      supportEmail: String(s.supportEmail || config.storeSettings?.supportEmail || 'bantuan@karsamart.id').trim(),
      supportPhone: String(s.supportPhone || config.storeSettings?.supportPhone || '').trim(),
    };
  }

  await config.save();
  await recordAudit({
    req,
    action: 'STORE_CONFIG_UPDATED',
    targetType: 'Admin',
    targetId: config._id,
  });

  return res.json({
    success: true,
    message: 'Pengaturan toko berhasil diperbarui.',
    config,
  });
});

// Coupons CRUD
export const listCoupons = asyncHandler(async (_req, res) => {
  const coupons = await Coupon.find().sort({ createdAt: -1 });
  return res.json({ success: true, coupons });
});

export const createCoupon = asyncHandler(async (req, res) => {
  const code = String(req.body.code || '').trim().toUpperCase();
  const title = String(req.body.title || '').trim();
  const discountType = req.body.discountType === 'fixed' ? 'fixed' : 'percent';
  const discountValue = Number(req.body.discountValue);

  if (code.length < 3) throw new AppError('Kode voucher minimal 3 karakter.', 400, 'VALIDATION_ERROR');
  if (!title) throw new AppError('Judul voucher wajib diisi.', 400, 'VALIDATION_ERROR');
  if (!Number.isFinite(discountValue) || discountValue <= 0) {
    throw new AppError('Nilai diskon harus lebih dari 0.', 400, 'VALIDATION_ERROR');
  }
  if (discountType === 'percent' && discountValue > 80) {
    throw new AppError('Diskon persentase maksimal 80%.', 400, 'VALIDATION_ERROR');
  }

  const expiresAt = req.body.expiresAt ? new Date(req.body.expiresAt) : new Date(Date.now() + 30 * 86400000);
  if (Number.isNaN(expiresAt.getTime())) {
    throw new AppError('Tanggal kedaluwarsa tidak valid.', 400, 'VALIDATION_ERROR');
  }

  const coupon = await Coupon.create({
    code,
    title,
    description: String(req.body.description || '').trim(),
    discountType,
    discountValue,
    maxDiscount: Math.max(0, Number(req.body.maxDiscount) || 0),
    minPurchase: Math.max(0, Number(req.body.minPurchase) || 0),
    usageLimit: Math.max(1, Number.parseInt(req.body.usageLimit, 10) || 100),
    expiresAt,
    isActive: req.body.isActive !== false,
  });

  await recordAudit({
    req,
    action: 'COUPON_CREATED',
    targetType: 'Coupon',
    targetId: coupon._id,
    details: coupon.code,
  });

  return res.status(201).json({
    success: true,
    message: 'Voucher berhasil dibuat.',
    coupon,
  });
});

export const updateCoupon = asyncHandler(async (req, res) => {
  const coupon = await Coupon.findById(req.params.id);
  if (!coupon) throw new AppError('Voucher tidak ditemukan.', 404, 'COUPON_NOT_FOUND');

  if (req.body.title !== undefined) coupon.title = String(req.body.title).trim();
  if (req.body.description !== undefined) coupon.description = String(req.body.description).trim();
  if (req.body.isActive !== undefined) coupon.isActive = Boolean(req.body.isActive);
  if (req.body.usageLimit !== undefined) coupon.usageLimit = Math.max(1, Number.parseInt(req.body.usageLimit, 10) || 100);
  if (req.body.minPurchase !== undefined) coupon.minPurchase = Math.max(0, Number(req.body.minPurchase) || 0);
  if (req.body.expiresAt) {
    const dt = new Date(req.body.expiresAt);
    if (!Number.isNaN(dt.getTime())) coupon.expiresAt = dt;
  }

  await coupon.save();
  return res.json({ success: true, message: 'Voucher diperbarui.', coupon });
});

export const deleteCoupon = asyncHandler(async (req, res) => {
  const deleted = await Coupon.findByIdAndDelete(req.params.id);
  if (!deleted) throw new AppError('Voucher tidak ditemukan.', 404, 'COUPON_NOT_FOUND');
  return res.json({ success: true, message: 'Voucher dihapus.' });
});

// Audit logs
export const listAuditLogs = asyncHandler(async (_req, res) => {
  const logs = await AuditLog.find().sort({ createdAt: -1 }).limit(100);
  return res.json({ success: true, logs });
});
