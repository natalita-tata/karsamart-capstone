import mongoose from 'mongoose';

const statusHistorySchema = new mongoose.Schema(
  {
    status: { type: String, required: true },
    note: { type: String, default: '' },
    updatedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const ordersSchema = new mongoose.Schema(
  {
    // Field wajib PDF ShopEZ
    userId: { type: String, required: true, index: true },
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, trim: true, lowercase: true },
    mobile: { type: String, required: true, trim: true },
    address: { type: String, required: true, trim: true },
    pincode: { type: String, required: true, trim: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    mainImg: { type: String, default: '' },
    size: { type: String, default: 'All Size' },
    quantity: { type: Number, required: true, min: 1 },
    price: { type: Number, required: true, min: 0 }, // Harga satuan final setelah diskon produk (server-authoritative)
    discount: { type: Number, default: 0, min: 0, max: 90 },
    paymentMethod: {
      type: String,
      required: true,
      enum: ['QRIS', 'Transfer Bank (VA)', 'E-Wallet', 'COD'],
    },
    orderDate: { type: String, required: true },
    deliveryDate: { type: String, default: '' },
    orderStatus: {
      type: String,
      default: 'order placed',
      enum: ['order placed', 'in-transit', 'delivered', 'cancelled'],
      index: true,
    },
    // Ekstensi produksi
    orderCode: { type: String, unique: true, sparse: true, index: true },
    productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', index: true },
    category: { type: String, default: 'Umum' },
    originalPrice: { type: Number, default: 0, min: 0 },
    shippingFee: { type: Number, default: 0, min: 0 },
    couponCode: { type: String, default: '' },
    couponDiscount: { type: Number, default: 0, min: 0 },
    totalAmount: { type: Number, required: true, min: 0 },
    paymentStatus: {
      type: String,
      enum: ['unpaid', 'paid', 'refunded'],
      default: 'unpaid',
    },
    trackingNumber: { type: String, default: '' },
    notes: { type: String, trim: true, maxlength: 500, default: '' },
    restocked: { type: Boolean, default: false },
    statusHistory: { type: [statusHistorySchema], default: [] },
  },
  { timestamps: true, collection: 'orders' }
);

ordersSchema.index({ userId: 1, createdAt: -1 });
ordersSchema.index({ orderStatus: 1, createdAt: -1 });

export const Orders = mongoose.model('Orders', ordersSchema);
export default Orders;
