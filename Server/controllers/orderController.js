import { Orders } from '../models/Orders.js';
import { Cart } from '../models/Cart.js';
import { Product } from '../models/Product.js';
import { Coupon } from '../models/Coupon.js';
import { Admin } from '../models/Admin.js';
import {
  calcDiscountedUnitPrice,
  calcShippingFee,
  calcCouponDiscount,
  formatIsoDate,
  addDaysIso,
  generateOrderCode,
} from '../utils/pricing.js';
import { isValidEmail } from '../utils/sanitize.js';
import { AppError, asyncHandler } from '../utils/errors.js';
import { recordAudit } from '../utils/audit.js';

const ALLOWED_PAYMENTS = new Set(['QRIS', 'Transfer Bank (VA)', 'E-Wallet', 'COD']);

export const checkout = asyncHandler(async (req, res) => {
  const userId = String(req.user._id);
  const {
    name,
    email,
    mobile,
    address,
    pincode,
    paymentMethod,
    couponCode = '',
    notes = '',
    mode = 'cart', // 'cart' atau 'buyNow'
    directItem = null,
    saveAddress = false,
  } = req.body;

  if (!name || String(name).trim().length < 2) {
    throw new AppError('Nama penerima wajib diisi.', 400, 'VALIDATION_ERROR');
  }
  if (!isValidEmail(String(email || ''))) {
    throw new AppError('Email penerima tidak valid.', 400, 'VALIDATION_ERROR');
  }
  if (!mobile || String(mobile).replace(/\D/g, '').length < 9) {
    throw new AppError('Nomor HP penerima tidak valid.', 400, 'VALIDATION_ERROR');
  }
  if (!address || String(address).trim().length < 10) {
    throw new AppError('Alamat pengiriman lengkap minimal 10 karakter.', 400, 'VALIDATION_ERROR');
  }
  if (!pincode || !/^\d{5,6}$/.test(String(pincode).trim())) {
    throw new AppError('Kode pos harus terdiri dari 5 atau 6 digit angka.', 400, 'VALIDATION_ERROR');
  }
  if (!ALLOWED_PAYMENTS.has(paymentMethod)) {
    throw new AppError('Metode pembayaran tidak didukung.', 400, 'INVALID_PAYMENT');
  }

  // Ambil item sumber dari database (server-authoritative — abaikan harga dari client)
  let lineInputs = [];
  if (mode === 'buyNow' && directItem?.productId) {
    const qty = Math.max(1, Number.parseInt(directItem.quantity, 10) || 1);
    lineInputs = [
      {
        productId: String(directItem.productId),
        size: String(directItem.size || '').trim(),
        quantity: qty,
        cartId: null,
      },
    ];
  } else {
    const cartItems = await Cart.find({ userId, selected: true });
    if (cartItems.length === 0) {
      throw new AppError('Tidak ada produk yang dipilih di keranjang.', 400, 'EMPTY_CART');
    }
    lineInputs = cartItems.map((c) => ({
      productId: String(c.productId),
      size: c.size,
      quantity: c.quantity,
      cartId: c._id,
    }));
  }

  // Validasi produk & hitung subtotal dari database
  const preparedLines = [];
  let subtotalAfterDiscount = 0;

  for (const line of lineInputs) {
    const product = await Product.findById(line.productId);
    if (!product || !product.isActive) {
      throw new AppError('Salah satu produk tidak lagi tersedia.', 404, 'PRODUCT_NOT_FOUND');
    }
    if (product.stock < line.quantity) {
      throw new AppError(`Stok "${product.title}" tidak mencukupi (sisa ${product.stock}).`, 400, 'INSUFFICIENT_STOCK');
    }

    const defaultSize = Array.isArray(product.sizes) && product.sizes.length > 0 ? product.sizes[0] : 'All Size';
    const chosenSize = line.size || defaultSize;
    const unitFinalPrice = calcDiscountedUnitPrice(product.price, product.discount);
    const lineSubtotal = unitFinalPrice * line.quantity;
    subtotalAfterDiscount += lineSubtotal;

    preparedLines.push({
      product,
      size: chosenSize,
      quantity: line.quantity,
      unitFinalPrice,
      lineSubtotal,
      cartId: line.cartId,
    });
  }

  // Hitung kupon dari DB (server-authoritative)
  let couponDoc = null;
  let totalCouponDiscount = 0;
  const cleanCode = String(couponCode || '').trim().toUpperCase();
  if (cleanCode) {
    couponDoc = await Coupon.findOne({ code: cleanCode, isActive: true });
    if (!couponDoc) {
      throw new AppError('Kode voucher tidak ditemukan atau tidak aktif.', 400, 'INVALID_COUPON');
    }
    if (new Date(couponDoc.expiresAt).getTime() < Date.now()) {
      throw new AppError('Kode voucher sudah kedaluwarsa.', 400, 'COUPON_EXPIRED');
    }
    if (couponDoc.usedCount >= couponDoc.usageLimit) {
      throw new AppError('Kuota penggunaan kode voucher telah habis.', 400, 'COUPON_EXHAUSTED');
    }
    if (subtotalAfterDiscount < couponDoc.minPurchase) {
      throw new AppError(
        `Minimal belanja untuk voucher ini adalah Rp ${couponDoc.minPurchase.toLocaleString('id-ID')}.`,
        400,
        'COUPON_MIN_NOT_MET'
      );
    }
    totalCouponDiscount = calcCouponDiscount(couponDoc, subtotalAfterDiscount);
  }

  // Ongkir dihitung server
  const config = await Admin.findOne().lean();
  const totalShipping = calcShippingFee(subtotalAfterDiscount, config?.storeSettings || {});

  // Pengurangan stok atomik dengan rollback manual jika ada item gagal di tengah
  const decremented = [];
  try {
    for (const item of preparedLines) {
      const updated = await Product.findOneAndUpdate(
        { _id: item.product._id, isActive: true, stock: { $gte: item.quantity } },
        { $inc: { stock: -item.quantity, soldCount: item.quantity } },
        { new: true }
      );
      if (!updated) {
        throw new AppError(`Stok "${item.product.title}" baru saja habis.`, 409, 'OUT_OF_STOCK');
      }
      decremented.push({ productId: item.product._id, quantity: item.quantity });
    }
  } catch (err) {
    for (const d of decremented) {
      await Product.updateOne(
        { _id: d.productId },
        { $inc: { stock: d.quantity, soldCount: -d.quantity } }
      );
    }
    throw err;
  }

  // Atomic increment coupon jika digunakan
  if (couponDoc && totalCouponDiscount > 0) {
    const updatedCoupon = await Coupon.findOneAndUpdate(
      { _id: couponDoc._id, usedCount: { $lt: couponDoc.usageLimit }, isActive: true },
      { $inc: { usedCount: 1 } }
    );
    if (!updatedCoupon) {
      for (const d of decremented) {
        await Product.updateOne(
          { _id: d.productId },
          { $inc: { stock: d.quantity, soldCount: -d.quantity } }
        );
      }
      throw new AppError('Kuota voucher baru saja habis.', 409, 'COUPON_EXHAUSTED');
    }
  }

  // Distribusi diskon kupon & ongkir proporsional per dokumen order
  const orderDate = formatIsoDate(new Date());
  const deliveryDate = addDaysIso(paymentMethod === 'COD' ? 4 : 3);
  const createdOrders = [];
  let remainingCoupon = totalCouponDiscount;

  for (let i = 0; i < preparedLines.length; i++) {
    const item = preparedLines[i];
    const isLast = i === preparedLines.length - 1;
    const shareCoupon =
      totalCouponDiscount > 0
        ? isLast
          ? remainingCoupon
          : Math.round((item.lineSubtotal / subtotalAfterDiscount) * totalCouponDiscount)
        : 0;
    remainingCoupon -= shareCoupon;

    const lineShipping = i === 0 ? totalShipping : 0;
    const lineTotal = Math.max(0, item.lineSubtotal - shareCoupon + lineShipping);

    const order = await Orders.create({
      userId,
      name: String(name).trim(),
      email: String(email).trim().toLowerCase(),
      mobile: String(mobile).trim(),
      address: String(address).trim(),
      pincode: String(pincode).trim(),
      title: item.product.title,
      description: item.product.description,
      mainImg: item.product.mainImg,
      size: item.size,
      quantity: item.quantity,
      price: item.unitFinalPrice,
      discount: item.product.discount,
      paymentMethod,
      orderDate,
      deliveryDate,
      orderStatus: 'order placed',
      orderCode: generateOrderCode(),
      productId: item.product._id,
      category: item.product.category,
      originalPrice: item.product.price,
      shippingFee: lineShipping,
      couponCode: shareCoupon > 0 ? couponDoc.code : '',
      couponDiscount: shareCoupon,
      totalAmount: lineTotal,
      paymentStatus: paymentMethod === 'COD' ? 'unpaid' : 'unpaid',
      notes: String(notes || '').trim().slice(0, 500),
      statusHistory: [
        {
          status: 'order placed',
          note: `Pesanan dibuat dengan metode ${paymentMethod}.`,
          updatedAt: new Date(),
        },
      ],
    });
    createdOrders.push(order);
  }

  // Hapus item keranjang yang berhasil di-checkout
  if (mode !== 'buyNow') {
    const cartIds = preparedLines.map((l) => l.cartId).filter(Boolean);
    if (cartIds.length > 0) {
      await Cart.deleteMany({ _id: { $in: cartIds }, userId });
    }
  }

  // Opsional simpan alamat ke profil pengguna
  if (saveAddress) {
    req.user.phone = String(mobile).trim();
    req.user.defaultAddress = {
      recipientName: String(name).trim(),
      mobile: String(mobile).trim(),
      address: String(address).trim(),
      city: req.user.defaultAddress?.city || '',
      province: req.user.defaultAddress?.province || '',
      pincode: String(pincode).trim(),
    };
    await req.user.save();
  }

  await recordAudit({
    req,
    action: 'ORDER_CREATED',
    targetType: 'Orders',
    targetId: createdOrders.map((o) => o.orderCode).join(','),
    status: 'success',
    details: `${createdOrders.length} pesanan, metode ${paymentMethod}.`,
  });

  const grandTotal = createdOrders.reduce((acc, o) => acc + o.totalAmount, 0);

  return res.status(201).json({
    success: true,
    message: 'Pesanan berhasil dibuat.',
    orders: createdOrders,
    summary: {
      count: createdOrders.length,
      subtotalAfterDiscount,
      couponDiscount: totalCouponDiscount,
      shippingFee: totalShipping,
      grandTotal,
      paymentMethod,
    },
  });
});

export const getMyOrders = asyncHandler(async (req, res) => {
  const userId = String(req.user._id);
  const status = String(req.query.status || '').trim();
  const filter = { userId };
  if (status && ['order placed', 'in-transit', 'delivered', 'cancelled'].includes(status)) {
    filter.orderStatus = status;
  }
  const orders = await Orders.find(filter).sort({ createdAt: -1 });
  return res.json({ success: true, orders });
});

export const getOrderById = asyncHandler(async (req, res) => {
  const order = await Orders.findById(req.params.id);
  if (!order) {
    throw new AppError('Pesanan tidak ditemukan.', 404, 'ORDER_NOT_FOUND');
  }
  const isOwner = String(order.userId) === String(req.user._id);
  if (!isOwner && req.user.usertype !== 'admin') {
    throw new AppError('Anda tidak memiliki akses ke pesanan ini.', 403, 'FORBIDDEN');
  }
  return res.json({ success: true, order });
});

export const confirmOrderPayment = asyncHandler(async (req, res) => {
  const order = await Orders.findById(req.params.id);
  if (!order) {
    throw new AppError('Pesanan tidak ditemukan.', 404, 'ORDER_NOT_FOUND');
  }
  if (String(order.userId) !== String(req.user._id)) {
    throw new AppError('Anda tidak memiliki akses ke pesanan ini.', 403, 'FORBIDDEN');
  }
  if (order.orderStatus === 'cancelled') {
    throw new AppError('Pesanan yang sudah dibatalkan tidak dapat dibayar.', 400, 'ORDER_CANCELLED');
  }
  if (order.paymentStatus === 'paid') {
    return res.json({ success: true, message: 'Pembayaran sudah terkonfirmasi.', order });
  }

  order.paymentStatus = 'paid';
  order.statusHistory.push({
    status: order.orderStatus,
    note: `Pembayaran melalui ${order.paymentMethod} berhasil diverifikasi.`,
    updatedAt: new Date(),
  });
  await order.save();

  await recordAudit({
    req,
    action: 'ORDER_PAID',
    targetType: 'Orders',
    targetId: order._id,
    status: 'success',
    details: `${order.orderCode} - Rp ${order.totalAmount}`,
  });

  return res.json({
    success: true,
    message: 'Pembayaran berhasil dikonfirmasi.',
    order,
  });
});

export const cancelMyOrder = asyncHandler(async (req, res) => {
  const order = await Orders.findById(req.params.id);
  if (!order) {
    throw new AppError('Pesanan tidak ditemukan.', 404, 'ORDER_NOT_FOUND');
  }
  if (String(order.userId) !== String(req.user._id)) {
    throw new AppError('Anda tidak memiliki akses ke pesanan ini.', 403, 'FORBIDDEN');
  }
  if (order.orderStatus === 'cancelled') {
    throw new AppError('Pesanan sudah dibatalkan sebelumnya.', 400, 'ALREADY_CANCELLED');
  }
  if (order.orderStatus === 'delivered') {
    throw new AppError('Pesanan yang sudah selesai diterima tidak dapat dibatalkan.', 400, 'CANNOT_CANCEL_DELIVERED');
  }

  const reason = String(req.body.reason || 'Dibatalkan oleh pembeli.').trim().slice(0, 200);
  order.orderStatus = 'cancelled';

  // Refund otomatis jika sebelumnya sudah dibayar
  const wasPaid = order.paymentStatus === 'paid';
  if (wasPaid) {
    order.paymentStatus = 'refunded';
  }

  // Restock otomatis
  if (!order.restocked && order.productId) {
    await Product.updateOne(
      { _id: order.productId },
      { $inc: { stock: order.quantity, soldCount: -order.quantity } }
    );
    order.restocked = true;
  }

  order.statusHistory.push({
    status: 'cancelled',
    note: wasPaid ? `${reason} Dana dikembalikan (refund).` : reason,
    updatedAt: new Date(),
  });
  await order.save();

  await recordAudit({
    req,
    action: 'ORDER_CANCELLED_BY_USER',
    targetType: 'Orders',
    targetId: order._id,
    status: 'success',
    details: `${order.orderCode} - restocked: ${order.restocked}, refunded: ${wasPaid}`,
  });

  return res.json({
    success: true,
    message: wasPaid
      ? 'Pesanan dibatalkan, stok dikembalikan, dan status pembayaran berubah menjadi dikembalikan (refund).'
      : 'Pesanan berhasil dibatalkan dan stok produk telah dikembalikan.',
    order,
  });
});
