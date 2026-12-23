import { env } from '../config/env.js';

export function notFoundHandler(req, res) {
  res.status(404).json({
    success: false,
    code: 'NOT_FOUND',
    message: `Endpoint tidak ditemukan: ${req.method} ${req.originalUrl}`,
  });
}

export function errorHandler(err, _req, res, _next) {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Terjadi kesalahan pada server.';
  let code = err.code || 'INTERNAL_ERROR';

  // MongoDB duplicate key
  if (err.code === 11000) {
    statusCode = 409;
    code = 'DUPLICATE_KEY';
    const field = Object.keys(err.keyPattern || {})[0] || 'data';
    message = field === 'email' ? 'Alamat email sudah terdaftar.' : `Data ${field} sudah digunakan.`;
  }

  // Mongoose ValidationError
  if (err.name === 'ValidationError') {
    statusCode = 400;
    code = 'VALIDATION_ERROR';
    message = Object.values(err.errors)
      .map((e) => e.message)
      .join(' ');
  }

  // Mongoose CastError (ObjectId tidak valid)
  if (err.name === 'CastError') {
    statusCode = 400;
    code = 'INVALID_ID';
    message = 'Format ID data tidak valid.';
  }

  if (statusCode >= 500 && env.isProd) {
    message = 'Terjadi kesalahan internal pada server. Silakan coba lagi.';
  }

  const payload = {
    success: false,
    code,
    message,
  };
  if (!env.isProd && statusCode >= 500) {
    payload.detail = err.message;
  }

  return res.status(statusCode).json(payload);
}
