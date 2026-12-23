const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

// Pola SQL injection umum (tautologi angka/huruf, komentar SQL setelah kutip/ekspresi, UNION, stacked queries, time-based, metadata)
const SQLI_PATTERNS = [
  /(\b(union\s+(all\s+)?select)\b)/i,
  /(\b(select\s+[\w*,\s.]{1,60}\s+from\s+\w+|insert\s+into\s+\w+|delete\s+from\s+\w+|update\s+\w+\s+set\s+|drop\s+(table|database)\b|truncate\s+table\b|alter\s+table\b|exec(\s|\()+)\b)/i,
  /(['"]\s*(or|and)\s+['"]?[a-z0-9_]+['"]?\s*=\s*['"]?[a-z0-9_]+)/i,
  /(['"]\s*(or|and)\s+\d+\s*=\s*\d+)/i,
  /(\b(or|and)\s+1\s*=\s*1\b|\b(or|and)\s+['"][a-z0-9]+['"]\s*=\s*['"][a-z0-9]+['"])/i,
  /(['";0-9)]\s*--(\s|$)|['"]\s*#)/i,
  /(\/\*[\s\S]*?\*\/|;\s*(drop|delete|select|update|insert|alter|truncate)\b)/i,
  /(\b(sleep|benchmark|pg_sleep)\s*\(|\bwaitfor\s+delay\b|\binformation_schema\b)/i,
];

// Pola NoSQL operator yang dikirim sebagai string pada query/body
const NOSQL_STRING_PATTERNS = [
  /(\$(where|ne|gt|gte|lt|lte|in|nin|regex|expr|function|accumulator)\b)/i,
];

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PASSWORD_RE = /^(?=.*[A-Za-z])(?=.*\d).{8,128}$/;

export function hasNoSqlOperator(value) {
  if (typeof value === 'string') {
    return NOSQL_STRING_PATTERNS.some((re) => re.test(value));
  }
  if (!value || typeof value !== 'object') return false;
  if (Array.isArray(value)) {
    return value.some(hasNoSqlOperator);
  }
  for (const key of Object.keys(value)) {
    if (key.startsWith('$') || key.includes('.') || FORBIDDEN_KEYS.has(key)) {
      return true;
    }
    if (hasNoSqlOperator(value[key])) return true;
  }
  return false;
}

export function hasSqlInjection(value) {
  if (typeof value === 'string') {
    return SQLI_PATTERNS.some((re) => re.test(value));
  }
  if (Array.isArray(value)) {
    return value.some(hasSqlInjection);
  }
  if (value && typeof value === 'object') {
    return Object.values(value).some(hasSqlInjection);
  }
  return false;
}

export function stripXssString(str) {
  if (typeof str !== 'string') return str;
  return str
    .replace(/<\s*script[^>]*>[\s\S]*?<\s*\/\s*script\s*>/gi, '')
    .replace(/<\s*(iframe|object|embed|style|link|meta)[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi, '')
    .replace(/<\s*(script|iframe|object|embed|img\s+[^>]*onerror)[^>]*\/?>/gi, '')
    .replace(/\bon[a-z]+\s*=\s*(['"]).*?\1/gi, '')
    .replace(/\bon[a-z]+\s*=\s*[^\s>]+/gi, '')
    .replace(/javascript\s*:/gi, '')
    .replace(/data\s*:\s*text\/html/gi, '')
    .replace(/[<>]/g, '')
    .trim();
}

export function sanitizeValue(value, skipKeys = new Set(['password', 'confirmPassword', 'currentPassword', 'newPassword', 'inviteCode'])) {
  if (typeof value === 'string') return stripXssString(value);
  if (Array.isArray(value)) return value.map((item) => sanitizeValue(item, skipKeys));
  if (value && typeof value === 'object') {
    const clean = {};
    for (const [k, v] of Object.entries(value)) {
      if (k.startsWith('$') || FORBIDDEN_KEYS.has(k)) continue;
      if (skipKeys.has(k)) {
        clean[k] = typeof v === 'string' ? v : '';
      } else {
        clean[k] = sanitizeValue(v, skipKeys);
      }
    }
    return clean;
  }
  return value;
}

export function isValidEmail(email) {
  return typeof email === 'string' && EMAIL_RE.test(email.trim());
}

export function isStrongPassword(password) {
  return typeof password === 'string' && PASSWORD_RE.test(password);
}

export function isSafeUrl(url) {
  if (typeof url !== 'string' || !url.trim()) return false;
  const trimmed = url.trim();
  if (trimmed.startsWith('/')) return !trimmed.startsWith('//');
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function escapeRegex(str) {
  return String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
