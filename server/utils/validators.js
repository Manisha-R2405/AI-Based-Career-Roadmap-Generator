const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const USER_CATEGORIES = [
  'Undergraduate student',
  'Postgraduate student',
  'Fresher',
  'Working professional',
  'Research scholar',
];

function isValidEmail(email) {
  return EMAIL_REGEX.test(String(email || '').trim());
}

function sanitizeText(value, maxLen = 500) {
  if (value === null || value === undefined) return '';
  return String(value).trim().slice(0, maxLen);
}

function safeJsonParse(str, fallback = []) {
  try {
    const parsed = JSON.parse(str);
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
}

function parsePositiveInt(value) {
  const n = Number(value);
  if (!Number.isInteger(n) || n <= 0) return null;
  return n;
}

module.exports = {
  USER_CATEGORIES,
  isValidEmail,
  sanitizeText,
  safeJsonParse,
  parsePositiveInt,
};
