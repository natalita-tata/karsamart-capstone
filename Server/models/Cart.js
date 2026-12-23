import mongoose from 'mongoose';

const cartSchema = new mongoose.Schema(
  {
    // Field wajib PDF ShopEZ
    userId: { type: String, required: true, index: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    mainImg: { type: String, default: '' },
    size: { type: String, default: 'All Size' },
    quantity: { type: Number, required: true, min: 1, default: 1 },
    price: { type: Number, required: true, min: 0 },
    discount: { type: Number, default: 0, min: 0, max: 90 },
    // Ekstensi produksi
    productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true, index: true },
    selected: { type: Boolean, default: true },
  },
  { timestamps: true, collection: 'cart' }
);

cartSchema.index({ userId: 1, productId: 1, size: 1 }, { unique: true });

export const Cart = mongoose.model('Cart', cartSchema);
export default Cart;
