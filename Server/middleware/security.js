import { hasNoSqlOperator, hasSqlInjection, sanitizeValue } from '../utils/sanitize.js';
import { recordAudit } from '../utils/audit.js';

export function securityGuard(req, res, next) {
  // 1. Blokir NoSQL $-operator & prototype pollution di body, query, dan params
  if (hasNoSqlOperator(req.body) || hasNoSqlOperator(req.query) || hasNoSqlOperator(req.params)) {
    recordAudit({
      req,
      action: 'SECURITY_NOSQL_BLOCKED',
      status: 'blocked',
      details: `${req.method} ${req.originalUrl}`,
    });
    return res.status(400).json({
      success: false,
      code: 'UNSAFE_INPUT',
      message: 'Permintaan ditolak karena mengandung karakter atau operator tidak valid.',
    });
  }

  // 2. Blokir pola SQL injection berbahaya di seluruh body (termasuk form login), query, dan params
  if (hasSqlInjection(req.body) || hasSqlInjection(req.query) || hasSqlInjection(req.params)) {
    recordAudit({
      req,
      action: 'SECURITY_SQLI_BLOCKED',
      status: 'blocked',
      details: `${req.method} ${req.originalUrl}`,
    });
    return res.status(400).json({
      success: false,
      code: 'UNSAFE_INPUT',
      message: 'Permintaan ditolak karena terdeteksi pola input tidak aman.',
    });
  }

  // 3. Sanitasi XSS pada seluruh input non-password
  if (req.body && typeof req.body === 'object') {
    req.body = sanitizeValue(req.body);
  }
  if (req.query && typeof req.query === 'object') {
    req.query = sanitizeValue(req.query);
  }
  if (req.params && typeof req.params === 'object') {
    req.params = sanitizeValue(req.params);
  }

  return next();
}
