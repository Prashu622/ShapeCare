import { HttpError } from './asyncHandler.js';

// ---------- accounts ----------
export const USERNAME_RE = /^[a-zA-Z0-9_]{3,20}$/;

/** Returns an error message, or null when the password is acceptable. */
export function validatePassword(password) {
  if (typeof password !== 'string') return 'Password is required';
  if (password.length < 8 || !/[a-zA-Z]/.test(password) || !/\d/.test(password))
    return 'Password must be at least 8 characters with a letter and a number';
  if (password.length > 72) return 'Password must be 72 characters or fewer'; // bcrypt ignores anything beyond 72 bytes
  return null;
}

// ---------- ids & query safety ----------
// Every id that comes from the outside is checked BEFORE it reaches a query. Without this,
// a body like { "patient": { "$ne": null } } would match the first patient in the collection.
const OBJECT_ID_RE = /^[a-f\d]{24}$/i;
export const isId = (v) => typeof v === 'string' && OBJECT_ID_RE.test(v);

export function requireId(value, label = 'id') {
  if (!isId(value)) throw new HttpError(400, `Invalid ${label}`);
  return value;
}

/** Express middleware for routes with a :id param. */
export function validateIdParam(req, _res, next) {
  next(isId(req.params.id) ? undefined : new HttpError(400, 'Invalid id'));
}

/** Query-string values can be arrays/objects (?status[$ne]=x). Only plain strings are accepted. */
export const qstr = (v) => (typeof v === 'string' ? v.trim() : '');

export const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// ---------- fields ----------
export const isValidPhone = (p) => typeof p === 'string' && /^[6-9]\d{9}$/.test(p.trim());
export const isValidEmail = (e) => typeof e === 'string' && e.length <= 120 && /^\S+@\S+\.\S+$/.test(e.trim());

export function requirePhone(value) {
  if (!isValidPhone(value)) throw new HttpError(400, 'Enter a valid 10-digit mobile number');
  return value.trim();
}

/** Optional email: empty -> '', otherwise must look like an email. */
export function optionalEmail(value) {
  if (value === undefined || value === null || value === '') return '';
  if (!isValidEmail(value)) throw new HttpError(400, 'Enter a valid email address');
  return value.trim().toLowerCase();
}

/** Trimmed string within [min, max] characters, or throws a 400 naming the field. */
export function requireString(value, label, { min = 1, max = 200 } = {}) {
  if (typeof value !== 'string') throw new HttpError(400, `${label} is required`);
  const v = value.trim();
  if (v.length < min) throw new HttpError(400, min <= 1 ? `${label} is required` : `${label} must be at least ${min} characters`);
  if (v.length > max) throw new HttpError(400, `${label} must be ${max} characters or fewer`);
  return v;
}

/** Optional string: undefined/null/'' -> ''. */
export function optionalString(value, label, max = 300) {
  if (value === undefined || value === null || value === '') return '';
  return requireString(value, label, { min: 1, max });
}

export function requireOneOf(value, allowed, label) {
  if (typeof value !== 'string' || !allowed.includes(value)) throw new HttpError(400, `Select a valid ${label}`);
  return value;
}

/** A finite number within [min, max]. Accepts numbers and numeric strings, never booleans/objects. */
export function requireNumber(value, label, { min = 0, max = 1e9, integer = false } = {}) {
  const ok = (typeof value === 'number' || (typeof value === 'string' && value.trim() !== '')) && Number.isFinite(Number(value));
  const n = Number(value);
  if (!ok) throw new HttpError(400, `${label} must be a number`);
  if (integer && !Number.isInteger(n)) throw new HttpError(400, `${label} must be a whole number`);
  if (n < min || n > max) throw new HttpError(400, `${label} must be between ${min} and ${max}`);
  return n;
}

/** Money helper: avoids 0.1 + 0.2 style float drift by rounding to paise. */
export const round2 = (n) => Math.round((Number(n) + Number.EPSILON) * 100) / 100;
