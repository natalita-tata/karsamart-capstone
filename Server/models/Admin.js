import mongoose from 'mongoose';

const bannerItemSchema = new mongoose.Schema(
  {
    title: { type: String, trim: true, default: '' },
    subtitle: { type: String, trim: true, default: '' },
    imageUrl: { type: String, trim: true, required: true },
    ctaLabel: { type: String, trim: true, default: 'Belanja Sekarang' },
    ctaLink: { type: String, trim: true, default: '/products' },
    isActive: { type: Boolean, default: true },
  },
  { _id: false }
);

const categoryMetaSchema = new mongoose.Schema(
  {
    name: { type: String, trim: true, required: true },
    slug: { type: String, trim: true, required: true },
    description: { type: String, trim: true, default: '' },
    imageUrl: { type: String, trim: true, default: '' },
  },
  { _id: false }
);

const adminSchema = new mongoose.Schema(
  {
    // Field wajib PDF ShopEZ
    banner: { type: String, default: '' },
    categories: { type: Array, default: [] },
    // Ekstensi produksi
    banners: { type: [bannerItemSchema], default: [] },
    categoryMeta: { type: [categoryMetaSchema], default: [] },
    storeSettings: {
      storeName: { type: String, default: 'KarsaMart' },
      tagline: { type: String, default: 'Belanja Seru, Harga Juara' },
      flatShippingFee: { type: Number, default: 12000, min: 0 },
      freeShippingThreshold: { type: Number, default: 150000, min: 0 },
      supportEmail: { type: String, default: 'bantuan@karsamart.id' },
      supportPhone: { type: String, default: '+62 21 5088 2026' },
    },
  },
  { timestamps: true, collection: 'admin' }
);

export const Admin = mongoose.model('Admin', adminSchema);
export default Admin;
