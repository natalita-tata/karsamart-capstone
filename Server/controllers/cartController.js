import { Cart } from '../models/Cart.js';
import { Product } from '../models/Product.js';
import { Admin } from '../models/Admin.js';
import { calcDiscountedUnitPrice, calcShippingFee } from '../utils/pricing.js';
import { AppError, asyncHandler } from '../utils/errors.js';

async function buildCartResponse(userId) {
  const [items, config] = await Promise.all([
    Cart.find({ userId }).sort({ createdAt: -1 }),
    Admin.findOne().lean(),
  ]);

  const productIds = items.map((i) => i.productId);
  const products = await Product.find({ _id: { $in: productIds } });
  const productMap = new Map(products.map((p) => [String(p._id), p]));

  const syncedItems = [];
  let totalMrp = 0;
  let totalAfterDiscount = 0;
  let selectedCount = 0;

  for (const item of items) {
    const product = productMap.get(String(item.productId));
    if (!product || !product.isActive) {
      await Cart.deleteOne({ _id: item._id });
      continue;
    }

    // Sinkronisasi harga & diskon selalu dari database (server-authoritative)
    const needsSync =
      item.price !== product.price ||
      item.discount !== product.discount ||
      item.title !== product.title ||
      item.mainImg !== product.mainImg;

    if (needsSync) {
      item.title = product.title;
      item.description = product.description;
      item.mainImg = product.mainImg;
      item.price = product.price;
      item.discount = product.discount;
      await item.save();
    }

    const finalUnitPrice = calcDiscountedUnitPrice(product.price, product.discount);
    const lineOriginal = product.price * item.quantity;
    const lineTotal = finalUnitPrice * item.quantity;

    if (item.selected) {
      totalMrp += lineOriginal;
      totalAfterDiscount += lineTotal;
      selectedCount += item.quantity;
    }

    syncedItems.push({
      ...item.toJSON(),
      finalUnitPrice,
      lineOriginal,
      lineTotal,
      stock: product.stock,
      category: product.category,
      availableSizes: product.sizes,
    });
  }

  const settings = config?.storeSettings || {};
  const discountAmount = Math.max(0, totalMrp - totalAfterDiscount);
  const shippingFee = calcShippingFee(totalAfterDiscount, settings);
  const freeShippingThreshold = Number(settings.freeShippingThreshold ?? 250000);
  const grandTotal = totalAfterDiscount + shippingFee;

  return {
    items: syncedItems,
    summary: {
      itemCount: syncedItems.reduce((acc, i) => acc + i.quantity, 0),
      selectedCount,
      totalMrp,
      discountAmount,
      subtotal: totalAfterDiscount,
      shippingFee,
      freeShippingThreshold,
      remainingForFreeShipping: Math.max(0, freeShippingThreshold - totalAfterDiscount),
      grandTotal,
    },
  };
}

export const getCart = asyncHandler(async (req, res) => {
  const data = await buildCartResponse(String(req.user._id));
  return res.json({ success: true, ...data });
});

export const addToCart = asyncHandler(async (req, res) => {
  const userId = String(req.user._id);
  const productId = String(req.body.productId || '').trim();
  const quantity = Math.max(1, Number.parseInt(req.body.quantity, 10) || 1);

  if (!productId) {
    throw new AppError('ID produk wajib diisi.', 400, 'VALIDATION_ERROR');
  }

  const product = await Product.findById(productId);
  if (!product || !product.isActive) {
    throw new AppError('Produk tidak ditemukan.', 404, 'PRODUCT_NOT_FOUND');
  }
  if (product.stock < 1) {
    throw new AppError('Stok produk sedang habis.', 400, 'OUT_OF_STOCK');
  }

  const defaultSize = Array.isArray(product.sizes) && product.sizes.length > 0 ? product.sizes[0] : 'All Size';
  const size = String(req.body.size || defaultSize).trim();
  if (Array.isArray(product.sizes) && product.sizes.length > 0 && !product.sizes.includes(size)) {
    throw new AppError('Ukuran atau varian yang dipilih tidak tersedia.', 400, 'INVALID_SIZE');
  }

  const existing = await Cart.findOne({ userId, productId: product._id, size });
  const targetQty = existing ? existing.quantity + quantity : quantity;
  if (targetQty > product.stock) {
    throw new AppError(`Jumlah melebihi stok tersedia (sisa ${product.stock}).`, 400, 'INSUFFICIENT_STOCK');
  }

  if (existing) {
    existing.quantity = targetQty;
    existing.selected = true;
    existing.price = product.price;
    existing.discount = product.discount;
    await existing.save();
  } else {
    await Cart.create({
      userId,
      productId: product._id,
      title: product.title,
      description: product.description,
      mainImg: product.mainImg,
      size,
      quantity,
      price: product.price,
      discount: product.discount,
      selected: true,
    });
  }

  const data = await buildCartResponse(userId);
  return res.status(201).json({
    success: true,
    message: 'Produk ditambahkan ke keranjang.',
    ...data,
  });
});

export const updateCartItem = asyncHandler(async (req, res) => {
  const userId = String(req.user._id);
  const item = await Cart.findOne({ _id: req.params.id, userId });
  if (!item) {
    throw new AppError('Item keranjang tidak ditemukan.', 404, 'CART_ITEM_NOT_FOUND');
  }

  const product = await Product.findById(item.productId);
  if (!product || !product.isActive) {
    await Cart.deleteOne({ _id: item._id });
    throw new AppError('Produk sudah tidak tersedia.', 404, 'PRODUCT_NOT_FOUND');
  }

  if (req.body.quantity !== undefined) {
    const qty = Number.parseInt(req.body.quantity, 10);
    if (!Number.isFinite(qty) || qty < 1) {
      throw new AppError('Jumlah minimal adalah 1.', 400, 'VALIDATION_ERROR');
    }
    if (qty > product.stock) {
      throw new AppError(`Jumlah melebihi stok tersedia (sisa ${product.stock}).`, 400, 'INSUFFICIENT_STOCK');
    }
    item.quantity = qty;
  }

  if (req.body.size !== undefined) {
    const size = String(req.body.size).trim();
    if (Array.isArray(product.sizes) && product.sizes.length > 0 && !product.sizes.includes(size)) {
      throw new AppError('Ukuran tidak tersedia.', 400, 'INVALID_SIZE');
    }
    item.size = size;
  }

  if (req.body.selected !== undefined) {
    item.selected = Boolean(req.body.selected);
  }

  await item.save();
  const data = await buildCartResponse(userId);
  return res.json({
    success: true,
    message: 'Keranjang diperbarui.',
    ...data,
  });
});

export const removeCartItem = asyncHandler(async (req, res) => {
  const userId = String(req.user._id);
  const deleted = await Cart.findOneAndDelete({ _id: req.params.id, userId });
  if (!deleted) {
    throw new AppError('Item keranjang tidak ditemukan.', 404, 'CART_ITEM_NOT_FOUND');
  }
  const data = await buildCartResponse(userId);
  return res.json({
    success: true,
    message: 'Produk dihapus dari keranjang.',
    ...data,
  });
});

export const clearCart = asyncHandler(async (req, res) => {
  const userId = String(req.user._id);
  await Cart.deleteMany({ userId });
  const data = await buildCartResponse(userId);
  return res.json({
    success: true,
    message: 'Keranjang dikosongkan.',
    ...data,
  });
});
