import { useCallback, useEffect, useState } from 'react';
import PageShell from '../../../components/common/PageShell.jsx';
import Badge from '../../../components/common/Badge.jsx';
import Button from '../../../components/common/Button.jsx';
import Loader from '../../../components/common/Loader.jsx';
import Modal from '../../../components/common/Modal.jsx';
import Pagination from '../../../components/common/Pagination.jsx';
import EmptyState from '../../../components/common/EmptyState.jsx';
import { adminService } from '../adminService.js';
import { bookingService } from '../../../services/bookingService.js';
import { paymentService } from '../../../services/paymentService.js';
import { BOOKING_STATUS_TONE, PAYMENT_STATUS_TONE } from '../../../utils/constants.js';
import { formatCurrency } from '../../../utils/formatCurrency.js';
import { formatDate, formatTime } from '../../../utils/formatDate.js';

const BOOKING_STATUSES = ['', 'CONFIRMED', 'PENDING', 'COMPLETED', 'CANCELLED', 'EXPIRED'];

export default function ManageBookings() {
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(0);
  const [data, setData] = useState({ items: [], totalPages: 0, totalItems: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [selected, setSelected] = useState(null);
  const [payments, setPayments] = useState([]);
  const [paymentsLoading, setPaymentsLoading] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [cancelling, setCancelling] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await adminService.bookings({ status, page, size: 12 });
      setData(res || { items: [], totalPages: 0, totalItems: 0 });
    } catch (err) {
      setError(err.message || 'Failed to load bookings');
    } finally {
      setLoading(false);
    }
  }, [status, page]);

  useEffect(() => {
    load();
  }, [load]);

  async function inspect(booking) {
    setSelected(booking);
    setCancelReason('');
    setPayments([]);
    setPaymentsLoading(true);
    try {
      const list = await paymentService.byBooking(booking.bookingId);
      setPayments(list || []);
    } catch {
      setPayments([]);
    } finally {
      setPaymentsLoading(false);
    }
  }

  async function cancelBooking() {
    if (!selected) return;
    setCancelling(true);
    setError('');
    setNotice('');
    try {
      const res = await bookingService.cancel(
        selected.bookingId,
        cancelReason.trim() || 'Cancelled by administrator'
      );
      setNotice(res?.message || 'Booking cancelled successfully.');
      setSelected(null);
      await load();
    } catch (err) {
      setError(err.message || 'Failed to cancel booking');
    } finally {
      setCancelling(false);
    }
  }

  return (
    <PageShell
      wide
      eyebrow="Reservations"
      title="Manage Bookings"
      subtitle="Monitor all court reservations, inspect payment records, and handle cancellations."
      actions={
        <Button variant="secondary" onClick={load}>
          ↻ Refresh
        </Button>
      }
    >
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {BOOKING_STATUSES.map((st) => (
            <button
              key={st || 'ALL'}
              type="button"
              onClick={() => {
                setPage(0);
                setStatus(st);
              }}
              className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                status === st
                  ? 'bg-slate-900 text-white'
                  : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              {st || 'All'}
            </button>
          ))}
        </div>
        <span className="text-xs font-medium text-slate-500 tabular-nums">
          {data.totalItems ?? 0} bookings
        </span>
      </div>

      {notice && (
        <div className="mb-4 flex items-center justify-between gap-3 rounded-xl border border-[#c7dbd0] bg-[#eaf3ed] px-4 py-3 text-sm font-medium text-[#18422f]">
          <span>{notice}</span>
          <button
            type="button"
            onClick={() => setNotice('')}
            className="cursor-pointer text-xs font-bold hover:underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {error && (
        <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {loading ? (
        <Loader label="Loading bookings..." />
      ) : data.items.length === 0 ? (
        <EmptyState
          icon="📅"
          title="No bookings found"
          description="There are no bookings matching this status filter."
        />
      ) : (
        <>
          <div className="surface-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[880px] text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-5 py-3.5">Reference</th>
                    <th className="px-4 py-3.5">Player</th>
                    <th className="px-4 py-3.5">Venue &amp; Court</th>
                    <th className="px-4 py-3.5">Slot</th>
                    <th className="px-4 py-3.5">Amount</th>
                    <th className="px-4 py-3.5">Status</th>
                    <th className="px-4 py-3.5">Payment</th>
                    <th className="px-5 py-3.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.items.map((b) => (
                    <tr key={b.bookingId} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3.5 font-mono text-xs font-semibold text-slate-800">
                        {b.bookingReference}
                      </td>
                      <td className="px-4 py-3.5 text-xs font-medium text-slate-700">
                        {b.userName || `User #${b.userId}`}
                      </td>
                      <td className="px-4 py-3.5 text-xs">
                        <p className="font-semibold text-slate-900">{b.facilityName}</p>
                        <p className="text-slate-500">{b.courtName}</p>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-600">
                        <p>{formatDate(b.startTime)}</p>
                        <p className="text-slate-400">
                          {formatTime(b.startTime)} – {formatTime(b.endTime)}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 font-semibold text-slate-900 tabular-nums">
                        {formatCurrency(b.finalAmount)}
                      </td>
                      <td className="px-4 py-3.5">
                        <Badge tone={BOOKING_STATUS_TONE[b.bookingStatus] || 'gray'} dot>
                          {b.bookingStatus}
                        </Badge>
                      </td>
                      <td className="px-4 py-3.5">
                        <Badge tone={PAYMENT_STATUS_TONE[b.paymentStatus] || 'gray'}>
                          {b.paymentStatus}
                        </Badge>
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <Button size="sm" variant="secondary" onClick={() => inspect(b)}>
                          Inspect
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <Pagination
            page={page + 1}
            totalPages={data.totalPages}
            onChange={(next) => setPage(next - 1)}
          />
        </>
      )}

      <Modal
        open={Boolean(selected)}
        title={`Booking ${selected?.bookingReference || ''}`}
        subtitle={selected ? `${selected.facilityName} · ${selected.courtName}` : ''}
        onClose={() => setSelected(null)}
        maxWidth="max-w-xl"
      >
        {selected && (
          <div className="space-y-5 text-sm">
            <div className="grid gap-3 rounded-xl bg-slate-50 p-4 sm:grid-cols-2">
              <div>
                <p className="text-xs font-semibold text-slate-500">Player</p>
                <p className="mt-0.5 font-medium text-slate-900">{selected.userName}</p>
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-500">Amount</p>
                <p className="mt-0.5 font-bold text-slate-900 tabular-nums">
                  {formatCurrency(selected.finalAmount)}
                </p>
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-500">Date &amp; Time</p>
                <p className="mt-0.5 text-slate-800">
                  {formatDate(selected.startTime)} · {formatTime(selected.startTime)} –{' '}
                  {formatTime(selected.endTime)}
                </p>
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-500">Statuses</p>
                <div className="mt-1 flex gap-1.5">
                  <Badge tone={BOOKING_STATUS_TONE[selected.bookingStatus] || 'gray'}>
                    {selected.bookingStatus}
                  </Badge>
                  <Badge tone={PAYMENT_STATUS_TONE[selected.paymentStatus] || 'gray'}>
                    {selected.paymentStatus}
                  </Badge>
                </div>
              </div>
            </div>

            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
                Payment History
              </p>
              {paymentsLoading ? (
                <Loader label="Loading transactions..." />
              ) : payments.length === 0 ? (
                <p className="rounded-xl border border-slate-200 p-4 text-center text-xs text-slate-500">
                  No payment records for this booking yet.
                </p>
              ) : (
                <div className="space-y-2">
                  {payments.map((p) => (
                    <div
                      key={p.paymentId}
                      className="flex items-center justify-between rounded-xl border border-slate-200 p-3 text-xs"
                    >
                      <div>
                        <p className="font-mono font-semibold text-slate-800">
                          {p.transactionReference || `PAY-${p.paymentId}`}
                        </p>
                        <p className="text-slate-500">
                          {p.paymentType} · {p.paymentMethod}
                          {p.paymentProvider ? ` (${p.paymentProvider})` : ''}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-bold text-slate-900 tabular-nums">
                          {formatCurrency(p.amount)}
                        </p>
                        <Badge tone={PAYMENT_STATUS_TONE[p.paymentStatus] || 'gray'}>
                          {p.paymentStatus}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {(selected.bookingStatus === 'PENDING' || selected.bookingStatus === 'CONFIRMED') && (
              <div className="space-y-3 border-t border-slate-100 pt-4">
                <input
                  type="text"
                  placeholder="Optional cancellation reason..."
                  value={cancelReason}
                  onChange={(e) => setCancelReason(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm outline-none focus:border-rose-400"
                />
                <div className="flex justify-end gap-2">
                  <Button variant="secondary" onClick={() => setSelected(null)}>
                    Close
                  </Button>
                  <Button variant="danger" disabled={cancelling} onClick={cancelBooking}>
                    {cancelling ? 'Cancelling...' : 'Cancel Booking'}
                  </Button>
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>
    </PageShell>
  );
}
