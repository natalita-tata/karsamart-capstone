import { verifyAccessToken } from '../utils/jwt.js';
import { RevokedToken } from '../models/RevokedToken.js';
import { User } from '../models/User.js';

function extractBearer(req) {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) return null;
  return header.slice(7).trim();
}

export async function authenticate(req, res, next) {
  try {
    const token = extractBearer(req);
    if (!token) {
      return res.status(401).json({
        success: false,
        code: 'UNAUTHORIZED',
        message: 'Silakan masuk terlebih dahulu untuk mengakses layanan ini.',
      });
    }

    const decoded = verifyAccessToken(token);
    if (!decoded?.jti || !decoded?.sub) {
      return res.status(401).json({
        success: false,
        code: 'INVALID_TOKEN',
        message: 'Sesi tidak valid. Silakan masuk kembali.',
      });
    }

    // Cek server-side logout blacklist
    const revoked = await RevokedToken.findOne({ jti: decoded.jti }).lean();
    if (revoked) {
      return res.status(401).json({
        success: false,
        code: 'TOKEN_REVOKED',
        message: 'Sesi telah berakhir. Silakan masuk kembali.',
      });
    }

    const user = await User.findById(decoded.sub);
    if (!user || !user.isActive) {
      return res.status(401).json({
        success: false,
        code: 'USER_INACTIVE',
        message: 'Akun tidak ditemukan atau sedang dinonaktifkan.',
      });
    }

    req.user = user;
    req.tokenPayload = decoded;
    return next();
  } catch (err) {
    return res.status(401).json({
      success: false,
      code: 'TOKEN_EXPIRED',
      message: 'Sesi login telah kedaluwarsa. Silakan masuk kembali.',
    });
  }
}

export async function optionalAuth(req, _res, next) {
  try {
    const token = extractBearer(req);
    if (!token) return next();
    const decoded = verifyAccessToken(token);
    if (!decoded?.jti || !decoded?.sub) return next();
    const revoked = await RevokedToken.findOne({ jti: decoded.jti }).lean();
    if (revoked) return next();
    const user = await User.findById(decoded.sub);
    if (user && user.isActive) {
      req.user = user;
      req.tokenPayload = decoded;
    }
  } catch {
    // Abaikan jika token opsional tidak valid
  }
  return next();
}

export function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        code: 'UNAUTHORIZED',
        message: 'Autentikasi diperlukan.',
      });
    }
    if (!allowedRoles.includes(req.user.usertype)) {
      return res.status(403).json({
        success: false,
        code: 'FORBIDDEN',
        message: 'Akses ditolak. Akun Anda tidak memiliki izin untuk halaman ini.',
      });
    }
    return next();
  };
}
