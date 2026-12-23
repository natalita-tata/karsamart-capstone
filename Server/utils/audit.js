import { AuditLog } from '../models/AuditLog.js';

export async function recordAudit({ req, user, action, targetType = '', targetId = '', status = 'success', details = '' }) {
  try {
    const actor = user || req?.user || null;
    await AuditLog.create({
      actorId: actor ? String(actor._id || actor.sub || '') : null,
      actorEmail: actor?.email || '',
      actorRole: actor?.usertype || actor?.role || 'anonymous',
      action,
      targetType,
      targetId: targetId ? String(targetId) : '',
      status,
      details: String(details).slice(0, 500),
      ip: req?.ip || req?.socket?.remoteAddress || '',
    });
  } catch (err) {
    // Audit log tidak boleh menggagalkan alur utama aplikasi
    console.warn('[AUDIT] Gagal mencatat log:', err.message);
  }
}
