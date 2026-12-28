import { formatCurrency } from './formatCurrency.js';
import { formatDate, formatTime } from './formatDate.js';

export const REMINDER_OPTIONS = [
  { minutes: 15, label: '15 min before' },
  { minutes: 30, label: '30 min before' },
  { minutes: 60, label: '1 hour before' },
  { minutes: 120, label: '2 hours before' },
  { minutes: 1440, label: '1 day before' },
];

export function normalizePhoneForWhatsApp(rawPhone, countryCode = '+91') {
  const digits = String(rawPhone || '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.length === 10) {
    const cc = String(countryCode || '+91').replace(/\D/g, '');
    return `${cc}${digits}`;
  }
  return digits;
}

export function formatDisplayPhone(rawPhone, countryCode = '+91') {
  const digits = String(rawPhone || '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.length === 10) {
    return `${countryCode} ${digits.slice(0, 5)} ${digits.slice(5)}`;
  }
  if (digits.length === 12 && digits.startsWith('91')) {
    return `+91 ${digits.slice(2, 7)} ${digits.slice(7)}`;
  }
  return `+${digits}`;
}

export function getReminderLabel(minutes) {
  const match = REMINDER_OPTIONS.find((o) => o.minutes === Number(minutes));
  return match ? match.label : `${minutes} min before`;
}

export function buildWhatsAppReminderUrl(booking = {}) {
  const phoneDigits = normalizePhoneForWhatsApp(booking.whatsappPhone);
  const payLabel =
    booking.paymentStatus === 'PAID'
      ? `Paid (${booking.paymentMethod || 'Online'})`
      : booking.paymentMethod === 'CASH'
        ? 'Pay Cash at Venue'
        : 'Payment Pending';

  const reminderNote = booking.reminderLeadMinutes
    ? `Reminder set: ${getReminderLabel(booking.reminderLeadMinutes)}`
    : 'See you on court!';

  const message = [
    `Hey! Here is your QuickCourt booking reminder:`,
    ``,
    `Ref: ${booking.bookingReference || 'QC-BOOKING'}`,
    `Venue: ${booking.facilityName || 'Sports Venue'}`,
    `Court: ${booking.courtName || 'Court'}`,
    `Date: ${formatDate(booking.startTime)}`,
    `Time: ${formatTime(booking.startTime)} - ${formatTime(booking.endTime)}`,
    `Amount: ${formatCurrency(booking.finalAmount)} (${payLabel})`,
    ``,
    reminderNote,
    `Directions: https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
      `${booking.facilityName || ''} Mumbai`
    )}`,
  ].join('\n');

  const encoded = encodeURIComponent(message);
  return phoneDigits
    ? `https://wa.me/${phoneDigits}?text=${encoded}`
    : `https://wa.me/?text=${encoded}`;
}
