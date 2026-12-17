const inr = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 2,
});

export const formatCurrency = (n) => inr.format(Number(n) || 0);

/** Local-date YYYY-MM-DD (avoids the UTC off-by-one you get from toISOString). */
export function todayISO() {
  const d = new Date();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}

export function formatDate(value) {
  if (!value) return '—';
  // Plain "YYYY-MM-DD" strings must be parsed as local dates, not UTC.
  const d = /^\d{4}-\d{2}-\d{2}$/.test(value) ? new Date(`${value}T00:00:00`) : new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function formatDateTime(value) {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatTime(hhmm) {
  if (!hhmm) return '—';
  const [h, m] = hhmm.split(':').map(Number);
  const suffix = h >= 12 ? 'PM' : 'AM';
  return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${suffix}`;
}

/** Whole days stayed, minimum 1 (a same-day stay is billed as one day). */
export function daysBetween(from, to = new Date()) {
  const ms = new Date(to) - new Date(from);
  return Math.max(1, Math.ceil(ms / 86400000));
}

export const isValidPhone = (p) => /^[6-9]\d{9}$/.test(String(p || '').trim());
export const isValidEmail = (e) => !e || /^\S+@\S+\.\S+$/.test(e);
