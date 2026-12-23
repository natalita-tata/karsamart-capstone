import mongoose from 'mongoose';

const auditLogSchema = new mongoose.Schema(
  {
    actorId: { type: String, default: null },
    actorEmail: { type: String, default: '' },
    actorRole: { type: String, default: 'anonymous' },
    action: { type: String, required: true, index: true },
    targetType: { type: String, default: '' },
    targetId: { type: String, default: '' },
    status: { type: String, enum: ['success', 'blocked', 'failed'], default: 'success' },
    details: { type: String, default: '' },
    ip: { type: String, default: '' },
  },
  { timestamps: true, collection: 'auditlogs' }
);

auditLogSchema.index({ createdAt: -1 });

export const AuditLog = mongoose.model('AuditLog', auditLogSchema);
export default AuditLog;
