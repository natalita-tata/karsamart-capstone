import mongoose from 'mongoose';

const addressSubSchema = new mongoose.Schema(
  {
    recipientName: { type: String, trim: true, default: '' },
    mobile: { type: String, trim: true, default: '' },
    address: { type: String, trim: true, default: '' },
    city: { type: String, trim: true, default: '' },
    province: { type: String, trim: true, default: '' },
    pincode: { type: String, trim: true, default: '' },
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    // Field wajib PDF ShopEZ
    username: { type: String, required: true, trim: true, minlength: 2, maxlength: 80 },
    password: { type: String, required: true, select: false },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    usertype: {
      type: String,
      required: true,
      enum: ['customer', 'admin'],
      default: 'customer',
    },
    // Ekstensi produksi
    phone: { type: String, trim: true, default: '' },
    defaultAddress: { type: addressSubSchema, default: () => ({}) },
    failedLoginAttempts: { type: Number, default: 0 },
    lockUntil: { type: Date, default: null },
    isActive: { type: Boolean, default: true },
    lastLoginAt: { type: Date, default: null },
  },
  { timestamps: true, collection: 'users' }
);

userSchema.index({ usertype: 1, isActive: 1 });

userSchema.methods.isLocked = function isLocked() {
  return Boolean(this.lockUntil && this.lockUntil.getTime() > Date.now());
};

userSchema.set('toJSON', {
  transform: (_doc, ret) => {
    delete ret.password;
    delete ret.__v;
    return ret;
  },
});

export const User = mongoose.model('User', userSchema);
export default User;
