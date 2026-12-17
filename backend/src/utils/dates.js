import { HOSPITAL_TZ, HOSPITAL_UTC_OFFSET } from '../config/constants.js';

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

/** True for a real calendar date written as YYYY-MM-DD (rejects 2026-02-31). */
export function isValidDateString(s) {
  if (typeof s !== 'string' || !DATE_RE.test(s)) return false;
  const d = new Date(`${s}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
}

export const isValidTimeString = (s) => typeof s === 'string' && TIME_RE.test(s);

/** Today's date in hospital time, as YYYY-MM-DD. */
export function todayStr(now = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: HOSPITAL_TZ }).format(now);
}

/** Current time in hospital time, as HH:mm (24h). */
export function nowTimeStr(now = new Date()) {
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: HOSPITAL_TZ,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(now);
}

export const currentYear = () => Number(todayStr().slice(0, 4));

/** Date-only string -> an actual instant (noon hospital time, so it never slips to another day). */
export const dateStringToInstant = (s) => new Date(`${s}T12:00:00${HOSPITAL_UTC_OFFSET}`);

/** Whole days between two instants, rounded up, minimum 1 (a same-day stay counts as one day). */
export function stayDays(from, to = new Date()) {
  return Math.max(1, Math.ceil((new Date(to) - new Date(from)) / 86400000));
}
