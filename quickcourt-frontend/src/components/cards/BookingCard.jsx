import Badge from '../common/Badge.jsx';
import { BOOKING_STATUS_TONE, PAYMENT_STATUS_TONE } from '../../utils/constants.js';
import { formatCurrency } from '../../utils/formatCurrency.js';
import { formatDate, formatTime } from '../../utils/formatDate.js';

export default function BookingCard({ booking = {}, actions }) {
  return (
    <div className="surface-card flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0 space-y-1.5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-xs font-bold text-slate-500">
            {booking.bookingReference}
          </span>
          <Badge tone={BOOKING_STATUS_TONE[booking.bookingStatus] || 'gray'} dot>
            {booking.bookingStatus}
          </Badge>
          <Badge tone={PAYMENT_STATUS_TONE[booking.paymentStatus] || 'gray'}>
            {booking.paymentStatus}
          </Badge>
        </div>
        <h3 className="text-base font-bold text-slate-900">
          {booking.facilityName || 'Facility'} · <span className="text-brand-700">{booking.courtName || 'Court'}</span>
        </h3>
        <p className="text-xs text-slate-500">
          {formatDate(booking.startTime)} · {formatTime(booking.startTime)} – {formatTime(booking.endTime)} ({booking.slotDurationMinutes} min)
        </p>
        {booking.cancellationReason && (
          <p className="text-xs text-rose-600">Cancelled: {booking.cancellationReason}</p>
        )}
      </div>

      <div className="flex items-center justify-between gap-4 sm:flex-col sm:items-end">
        <p className="text-lg font-bold text-slate-900 tabular-nums">
          {formatCurrency(booking.finalAmount)}
        </p>
        {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
      </div>
    </div>
  );
}
