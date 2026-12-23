import bcrypt from 'bcryptjs';
import { User } from '../models/User.js';
import { RevokedToken } from '../models/RevokedToken.js';
import { env } from '../config/env.js';
import { signAccessToken, safeCompareSecret } from '../utils/jwt.js';
import { isValidEmail, isStrongPassword } from '../utils/sanitize.js';
import { AppError, asyncHandler } from '../utils/errors.js';
import { recordAudit } from '../utils/audit.js';

const BCRYPT_ROUNDS = 12;
const MAX_FAILED_ATTEMPTS = 5;
const LOCK_DURATION_MS = 15 * 60 * 1000;

async function handleFailedLogin(user, req, portalRole) {
  user.failedLoginAttempts = (user.failedLoginAttempts || 0) + 1;
  if (user.failedLoginAttempts >= MAX_FAILED_ATTEMPTS) {
    user.lockUntil = new Date(Date.now() + LOCK_DURATION_MS);
    await user.save();
    await recordAudit({
      req,
      user,
      action: 'LOGIN_LOCKED',
      status: 'blocked',
      details: `Akun dikunci 15 menit setelah ${MAX_FAILED_ATTEMPTS}x gagal pada portal ${portalRole}.`,
    });
    throw new AppError(
      'Akun terkunci sementara selama 15 menit karena terlalu banyak percobaan gagal.',
      429,
      'ACCOUNT_LOCKED'
    );
  }
  await user.save();
  const remaining = MAX_FAILED_ATTEMPTS - user.failedLoginAttempts;
  await recordAudit({
    req,
    user,
    action: 'LOGIN_FAILED',
    status: 'failed',
    details: `Password salah pada portal ${portalRole}. Sisa percobaan: ${remaining}`,
  });
  throw new AppError(`Email atau kata sandi tidak sesuai. Sisa percobaan: ${remaining}.`, 401, 'INVALID_CREDENTIALS');
}

async function performLogin(req, res, expectedRole) {
  if (typeof req.body.email !== 'string' || typeof req.body.password !== 'string') {
    throw new AppError('Format kredensial tidak valid.', 400, 'VALIDATION_ERROR');
  }
  const email = req.body.email.trim().toLowerCase();
  const password = req.body.password;

  if (!isValidEmail(email) || !password) {
    throw new AppError('Email dan kata sandi wajib diisi dengan benar.', 400, 'VALIDATION_ERROR');
  }

  const user = await User.findOne({ email }).select('+password');
  if (!user) {
    throw new AppError('Email atau kata sandi tidak sesuai.', 401, 'INVALID_CREDENTIALS');
  }

  if (!user.isActive) {
    throw new AppError('Akun ini sedang dinonaktifkan. Hubungi pengelola.', 403, 'ACCOUNT_DISABLED');
  }

  if (user.isLocked()) {
    const minutesLeft = Math.max(1, Math.ceil((user.lockUntil.getTime() - Date.now()) / 60000));
    throw new AppError(
      `Akun terkunci sementara. Coba lagi dalam ${minutesLeft} menit.`,
      429,
      'ACCOUNT_LOCKED'
    );
  }

  const isMatch = await bcrypt.compare(password, user.password);
  if (!isMatch) {
    return handleFailedLogin(user, req, expectedRole);
  }

  // Validasi pemisahan portal role — HTTP 403 jika salah portal
  if (user.usertype !== expectedRole) {
    await recordAudit({
      req,
      user,
      action: 'LOGIN_WRONG_PORTAL',
      status: 'blocked',
      details: `Akun ${user.usertype} mencoba masuk melalui portal ${expectedRole}.`,
    });
    const portalLabel = expectedRole === 'admin' ? 'Admin' : 'Pelanggan';
    throw new AppError(
      `Akun ini tidak terdaftar sebagai ${portalLabel}. Gunakan halaman masuk yang sesuai.`,
      403,
      'WRONG_PORTAL'
    );
  }

  user.failedLoginAttempts = 0;
  user.lockUntil = null;
  user.lastLoginAt = new Date();
  await user.save();

  const { token } = signAccessToken(user);

  await recordAudit({
    req,
    user,
    action: expectedRole === 'admin' ? 'ADMIN_LOGIN_SUCCESS' : 'USER_LOGIN_SUCCESS',
    status: 'success',
  });

  return res.json({
    success: true,
    message: 'Berhasil masuk.',
    token,
    user: user.toJSON(),
  });
}

// POST /api/auth/register — selalu membuat akun customer
export const registerUser = asyncHandler(async (req, res) => {
  if (
    typeof req.body.username !== 'string' ||
    typeof req.body.email !== 'string' ||
    typeof req.body.password !== 'string'
  ) {
    throw new AppError('Format data pendaftaran tidak valid.', 400, 'VALIDATION_ERROR');
  }
  const username = req.body.username.trim();
  const email = req.body.email.trim().toLowerCase();
  const password = req.body.password;
  const confirmPassword = String(req.body.confirmPassword || '');

  // Catat bila ada percobaan manipulasi field role/usertype dari publik
  if (
    (req.body.usertype && String(req.body.usertype).toLowerCase() !== 'customer') ||
    req.body.role ||
    req.body.isAdmin
  ) {
    await recordAudit({
      req,
      action: 'PRIVILEGE_ESCALATION_IGNORED',
      status: 'blocked',
      details: `Percobaan injeksi role pada registrasi publik oleh ${email}`,
    });
  }

  if (username.length < 2 || username.length > 80) {
    throw new AppError('Nama lengkap harus terdiri dari 2 hingga 80 karakter.', 400, 'VALIDATION_ERROR');
  }
  if (!isValidEmail(email)) {
    throw new AppError('Format alamat email tidak valid.', 400, 'VALIDATION_ERROR');
  }
  if (!isStrongPassword(password)) {
    throw new AppError('Kata sandi minimal 8 karakter dengan kombinasi huruf dan angka.', 400, 'WEAK_PASSWORD');
  }
  if (password !== confirmPassword) {
    throw new AppError('Konfirmasi kata sandi tidak cocok.', 400, 'PASSWORD_MISMATCH');
  }

  const existing = await User.findOne({ email }).lean();
  if (existing) {
    throw new AppError('Alamat email sudah terdaftar.', 409, 'EMAIL_EXISTS');
  }

  const hashedPassword = await bcrypt.hash(password, BCRYPT_ROUNDS);
  const user = await User.create({
    username,
    email,
    password: hashedPassword,
    usertype: 'customer', // Pendaftaran publik selalu customer
    phone: String(req.body.phone || '').trim(),
  });

  const { token } = signAccessToken(user);

  await recordAudit({
    req,
    user,
    action: 'USER_REGISTER',
    status: 'success',
  });

  return res.status(201).json({
    success: true,
    message: 'Pendaftaran berhasil. Selamat datang di KarsaMart.',
    token,
    user: user.toJSON(),
  });
});

// POST /api/auth/admin/register — wajib kode otorisasi server
export const registerAdmin = asyncHandler(async (req, res) => {
  if (
    typeof req.body.username !== 'string' ||
    typeof req.body.email !== 'string' ||
    typeof req.body.password !== 'string' ||
    typeof req.body.inviteCode !== 'string'
  ) {
    throw new AppError('Format data registrasi pengelola tidak valid.', 400, 'VALIDATION_ERROR');
  }
  const username = req.body.username.trim();
  const email = req.body.email.trim().toLowerCase();
  const password = req.body.password;
  const confirmPassword = String(req.body.confirmPassword || '');
  const inviteCode = req.body.inviteCode;

  if (!env.adminInviteCode) {
    throw new AppError('Pendaftaran admin sedang tidak diaktifkan pada server.', 403, 'ADMIN_REG_DISABLED');
  }
  if (!safeCompareSecret(inviteCode, env.adminInviteCode)) {
    await recordAudit({
      req,
      action: 'ADMIN_REGISTER_INVALID_CODE',
      status: 'blocked',
      details: `Percobaan daftar admin dengan email ${email}`,
    });
    throw new AppError('Kode otorisasi admin tidak valid.', 403, 'INVALID_INVITE_CODE');
  }
  if (username.length < 2 || username.length > 80) {
    throw new AppError('Nama lengkap harus terdiri dari 2 hingga 80 karakter.', 400, 'VALIDATION_ERROR');
  }
  if (!isValidEmail(email)) {
    throw new AppError('Format alamat email tidak valid.', 400, 'VALIDATION_ERROR');
  }
  if (!isStrongPassword(password)) {
    throw new AppError('Kata sandi minimal 8 karakter dengan kombinasi huruf dan angka.', 400, 'WEAK_PASSWORD');
  }
  if (password !== confirmPassword) {
    throw new AppError('Konfirmasi kata sandi tidak cocok.', 400, 'PASSWORD_MISMATCH');
  }

  const existing = await User.findOne({ email }).lean();
  if (existing) {
    throw new AppError('Alamat email sudah terdaftar.', 409, 'EMAIL_EXISTS');
  }

  const hashedPassword = await bcrypt.hash(password, BCRYPT_ROUNDS);
  const user = await User.create({
    username,
    email,
    password: hashedPassword,
    usertype: 'admin',
  });

  const { token } = signAccessToken(user);

  await recordAudit({
    req,
    user,
    action: 'ADMIN_REGISTER',
    status: 'success',
  });

  return res.status(201).json({
    success: true,
    message: 'Akun pengelola berhasil dibuat.',
    token,
    user: user.toJSON(),
  });
});

export const loginUser = asyncHandler(async (req, res) => performLogin(req, res, 'customer'));
export const loginAdmin = asyncHandler(async (req, res) => performLogin(req, res, 'admin'));

// POST /api/auth/logout — blacklist jti di MongoDB
export const logout = asyncHandler(async (req, res) => {
  const { jti, exp, sub } = req.tokenPayload || {};
  if (jti) {
    const expiresAt = exp ? new Date(exp * 1000) : new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    await RevokedToken.updateOne(
      { jti },
      { $setOnInsert: { jti, userId: sub || null, expiresAt } },
      { upsert: true }
    );
  }
  await recordAudit({
    req,
    action: 'LOGOUT',
    status: 'success',
  });
  return res.json({
    success: true,
    message: 'Anda telah keluar dari akun.',
  });
});

export const getMe = asyncHandler(async (req, res) => {
  return res.json({
    success: true,
    user: req.user.toJSON(),
  });
});

export const updateProfile = asyncHandler(async (req, res) => {
  const user = req.user;
  if (req.body.username !== undefined) {
    const username = String(req.body.username).trim();
    if (username.length < 2 || username.length > 80) {
      throw new AppError('Nama harus terdiri dari 2 hingga 80 karakter.', 400, 'VALIDATION_ERROR');
    }
    user.username = username;
  }
  if (req.body.phone !== undefined) {
    user.phone = String(req.body.phone).trim().slice(0, 20);
  }
  if (req.body.defaultAddress && typeof req.body.defaultAddress === 'object') {
    const addr = req.body.defaultAddress;
    user.defaultAddress = {
      recipientName: String(addr.recipientName || '').trim().slice(0, 80),
      mobile: String(addr.mobile || '').trim().slice(0, 20),
      address: String(addr.address || '').trim().slice(0, 400),
      city: String(addr.city || '').trim().slice(0, 80),
      province: String(addr.province || '').trim().slice(0, 80),
      pincode: String(addr.pincode || '').trim().slice(0, 10),
    };
  }
  await user.save();
  return res.json({
    success: true,
    message: 'Profil berhasil diperbarui.',
    user: user.toJSON(),
  });
});

export const changePassword = asyncHandler(async (req, res) => {
  const currentPassword = String(req.body.currentPassword || '');
  const newPassword = String(req.body.newPassword || '');
  const confirmPassword = String(req.body.confirmPassword || '');

  if (!currentPassword || !newPassword) {
    throw new AppError('Kata sandi lama dan baru wajib diisi.', 400, 'VALIDATION_ERROR');
  }
  if (!isStrongPassword(newPassword)) {
    throw new AppError('Kata sandi baru minimal 8 karakter dengan kombinasi huruf dan angka.', 400, 'WEAK_PASSWORD');
  }
  if (newPassword !== confirmPassword) {
    throw new AppError('Konfirmasi kata sandi baru tidak cocok.', 400, 'PASSWORD_MISMATCH');
  }

  const user = await User.findById(req.user._id).select('+password');
  const isMatch = await bcrypt.compare(currentPassword, user.password);
  if (!isMatch) {
    throw new AppError('Kata sandi lama tidak sesuai.', 401, 'INVALID_PASSWORD');
  }

  user.password = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);
  await user.save();

  await recordAudit({
    req,
    user,
    action: 'PASSWORD_CHANGED',
    status: 'success',
  });

  return res.json({
    success: true,
    message: 'Kata sandi berhasil diperbarui.',
  });
});
