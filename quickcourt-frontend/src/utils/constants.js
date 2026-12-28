export const ROLES = {
  PLAYER: 'PLAYER',
  OWNER: 'OWNER',
  ADMIN: 'ADMIN',
};

export const ROLE_LABEL = {
  PLAYER: 'Player',
  OWNER: 'Facility Owner',
  ADMIN: 'Administrator',
};

export const FACILITY_STATUS_TONE = {
  APPROVED: 'green',
  PENDING: 'amber',
  DRAFT: 'gray',
  REJECTED: 'red',
  INACTIVE: 'gray',
};

export const BOOKING_STATUS_TONE = {
  CONFIRMED: 'green',
  COMPLETED: 'blue',
  PENDING: 'amber',
  CANCELLED: 'red',
  EXPIRED: 'gray',
};

export const PAYMENT_STATUS_TONE = {
  PAID: 'green',
  SUCCESS: 'green',
  PENDING: 'amber',
  INITIATED: 'amber',
  UNPAID: 'gray',
  FAILED: 'red',
  REFUNDED: 'blue',
  PARTIALLY_REFUNDED: 'blue',
};

export const SLOT_STATUS_STYLE = {
  AVAILABLE: 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:border-emerald-500 hover:bg-emerald-100',
  BOOKED: 'border-slate-200 bg-slate-100 text-slate-400 cursor-not-allowed line-through',
  BLOCKED: 'border-amber-200 bg-amber-50 text-amber-700 cursor-not-allowed',
  PAST: 'border-slate-100 bg-slate-50 text-slate-300 cursor-not-allowed',
  CLOSED: 'border-slate-100 bg-slate-50 text-slate-400 cursor-not-allowed',
};

export const DAY_NAMES = [
  { dayOfWeek: 1, label: 'Monday', short: 'Mon' },
  { dayOfWeek: 2, label: 'Tuesday', short: 'Tue' },
  { dayOfWeek: 3, label: 'Wednesday', short: 'Wed' },
  { dayOfWeek: 4, label: 'Thursday', short: 'Thu' },
  { dayOfWeek: 5, label: 'Friday', short: 'Fri' },
  { dayOfWeek: 6, label: 'Saturday', short: 'Sat' },
  { dayOfWeek: 7, label: 'Sunday', short: 'Sun' },
];

export function buildQuery(params = {}) {
  const clean = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && String(value).trim() !== '') {
      clean.set(key, String(value).trim());
    }
  });
  const qs = clean.toString();
  return qs ? `?${qs}` : '';
}

export function getHomePathForRole(role) {
  const normalized = String(role || '').toUpperCase();
  if (normalized === 'ADMIN') return '/admin';
  if (normalized === 'OWNER' || normalized === 'FACILITY_MANAGER') return '/manager';
  return '/user';
}
