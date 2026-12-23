import mongoose from 'mongoose';

const productSchema = new mongoose.Schema(
  {
    // Field wajib PDF ShopEZ
    title: { type: String, required: true, trim: true, maxlength: 140 },
    description: { type: String, required: true, trim: true, maxlength: 3000 },
    mainImg: { type: String, required: true, trim: true },
    carousel: { type: Array, default: [] },
    sizes: { type: Array, default: ['All Size'] },
    category: { type: String, required: true, trim: true, index: true },
    gender: {
      type: String,
      required: true,
      enum: ['Pria', 'Wanita', 'Unisex'],
      default: 'Unisex',
      index: true,
    },
    price: { type: Number, required: true, min: 0 },
    discount: { type: Number, default: 0, min: 0, max: 90 },
    // Ekstensi produksi
    brand: { type: String, trim: true, default: 'Karsa Pilihan' },
    stock: { type: Number, required: true, min: 0, default: 20 },
    ratingAvg: { type: Number, default: 0, min: 0, max: 5 },
    reviewCount: { type: Number, default: 0, min: 0 },
    soldCount: { type: Number, default: 0, min: 0 },
    isFeatured: { type: Boolean, default: false },
    tags: { type: [String], default: [] },
    isActive: { type: Boolean, default: true, index: true },
  },
  { timestamps: true, collection: 'products' }
);

productSchema.index({ title: 'text', description: 'text', brand: 'text', category: 'text' });
productSchema.index({ category: 1, gender: 1, price: 1 });
productSchema.index({ soldCount: -1, ratingAvg: -1 });

productSchema.virtual('finalPrice').get(function finalPrice() {
  const pct = Math.min(Math.max(Number(this.discount) || 0, 0), 90);
  return Math.round(this.price * (1 - pct / 100));
});

productSchema.set('toJSON', { virtuals: true });
productSchema.set('toObject', { virtuals: true });

export const Product = mongoose.model('Product', productSchema);
export default Product;
