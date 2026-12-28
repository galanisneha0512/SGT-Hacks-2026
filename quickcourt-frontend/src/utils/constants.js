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
  AVAILABLE: 'border-[#cde2d6] bg-[#f2f7f4] text-[#18422f] hover:border-[#18422f] hover:bg-[#e5f0ea]',
  BOOKED: 'border-[#e4e9e6] bg-[#f4f6f5] text-[#98a39d] cursor-not-allowed line-through',
  BLOCKED: 'border-[#ecd8b0] bg-[#fcf4e6] text-[#8a5a10] cursor-not-allowed',
  PAST: 'border-[#edf1ee] bg-[#f8faf8] text-[#adb7b1] cursor-not-allowed',
  CLOSED: 'border-[#edf1ee] bg-[#f8faf8] text-[#9aa59f] cursor-not-allowed',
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
