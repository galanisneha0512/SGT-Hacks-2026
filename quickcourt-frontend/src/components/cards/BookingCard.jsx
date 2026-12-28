import Badge from '../common/Badge.jsx';
import { IconWhatsApp } from '../common/Icons.jsx';
import { BOOKING_STATUS_TONE, PAYMENT_STATUS_TONE } from '../../utils/constants.js';
import { buildWhatsAppReminderUrl, getReminderLabel } from '../../utils/whatsapp.js';
import { formatCurrency } from '../../utils/formatCurrency.js';
import { formatDate, formatTime } from '../../utils/formatDate.js';

export default function BookingCard({ booking = {}, actions }) {
  return (
    <div className="surface-card flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0 space-y-1.5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-xs font-bold text-[#66716b]">
            {booking.bookingReference}
          </span>
          <Badge tone={BOOKING_STATUS_TONE[booking.bookingStatus] || 'gray'} dot>
            {booking.bookingStatus}
          </Badge>
          <Badge tone={PAYMENT_STATUS_TONE[booking.paymentStatus] || 'gray'}>
            {booking.paymentStatus}
          </Badge>
        </div>
        <h3 className="text-base font-bold text-[#111814]">
          {booking.facilityName || 'Facility'} ·{' '}
          <span className="text-[#18422f]">{booking.courtName || 'Court'}</span>
        </h3>
        <p className="text-xs text-[#66716b]">
          {formatDate(booking.startTime)} · {formatTime(booking.startTime)} – {formatTime(booking.endTime)} ({booking.slotDurationMinutes} min)
        </p>
        {booking.whatsappReminder && (
          <div className="flex flex-wrap items-center gap-2 pt-0.5 text-[11px]">
            <span className="inline-flex items-center gap-1 rounded-full bg-[#25D366]/12 px-2.5 py-0.5 font-semibold text-[#128C7E]">
              <IconWhatsApp className="h-3.5 w-3.5" />
              {booking.whatsappPhone || 'WhatsApp reminder'}
              {booking.reminderLeadMinutes ? ` · ${getReminderLabel(booking.reminderLeadMinutes)}` : ''}
            </span>
            {(booking.bookingStatus === 'CONFIRMED' || booking.bookingStatus === 'PENDING') && (
              <a
                href={buildWhatsAppReminderUrl(booking)}
                target="_blank"
                rel="noreferrer"
                className="font-bold text-[#128C7E] hover:underline"
              >
                Send reminder →
              </a>
            )}
          </div>
        )}
        {booking.cancellationReason && (
          <p className="text-xs text-[#a33333]">Cancelled: {booking.cancellationReason}</p>
        )}
      </div>

      <div className="flex items-center justify-between gap-4 sm:flex-col sm:items-end">
        <p className="text-lg font-extrabold text-[#111814] tabular-nums">
          {formatCurrency(booking.finalAmount)}
        </p>
        {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
      </div>
    </div>
  );
}
