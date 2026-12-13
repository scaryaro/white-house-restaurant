export function money(minor: number, currency = 'NGN', locale = 'en-NG') {
  const whole = minor % 100 === 0;
  return new Intl.NumberFormat(locale, { style: 'currency', currency, minimumFractionDigits: whole ? 0 : 2, maximumFractionDigits: whole ? 0 : 2 }).format(minor / 100);
}
export const toMinor = (v: string | number) => Math.round(Number(v) * 100);
export const fromMinor = (m: number) => (m / 100).toString();

export function normalizePhone(raw: string, cc = '234'): string | null {
  let s = raw.trim().replace(/[\s\-().]/g, '');
  if (s.startsWith('00')) s = '+' + s.slice(2);
  let d: string;
  if (s.startsWith('+')) d = s.slice(1);
  else if (s.startsWith('0')) d = cc + s.slice(1);
  else if (s.startsWith(cc) && s.length >= cc.length + 9) d = s;
  else d = cc + s;
  return /^\d{10,15}$/.test(d) ? '+' + d : null;
}

export const timeAgo = (iso: string) => {
  const s = Math.max(1, Math.round((Date.now() - new Date(iso).getTime()) / 1000));
  if (s < 60) return `${s}s ago`;
  if (s < 3600) return `${Math.round(s / 60)}m ago`;
  if (s < 86400) return `${Math.round(s / 3600)}h ago`;
  return `${Math.round(s / 86400)}d ago`;
};
export const dateTime = (iso: string, locale = 'en-NG') =>
  new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(iso));

export const DAY_NAMES: Record<string, string> = { mon: 'Monday', tue: 'Tuesday', wed: 'Wednesday', thu: 'Thursday', fri: 'Friday', sat: 'Saturday', sun: 'Sunday' };
export const DAY_ORDER = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'] as const;
export const to12h = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number);
  return `${((h + 11) % 12) + 1}${m ? ':' + String(m).padStart(2, '0') : ''} ${h < 12 ? 'AM' : 'PM'}`;
};

export const STATUS_LABEL: Record<string, string> = {
  AWAITING_VERIFICATION: 'Awaiting verification', CANCELLATION_REQUESTED: 'Cancellation requested', CONFIRMED: 'Payment confirmed', PREPARING: 'Preparing', READY: 'Ready',
  COMPLETED: 'Completed', CANCELLED: 'Cancelled', PAYMENT_REJECTED: 'Payment rejected',
};
