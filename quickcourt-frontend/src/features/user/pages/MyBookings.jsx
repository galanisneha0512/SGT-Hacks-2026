import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import PageShell from '../../../components/common/PageShell.jsx';
import BookingCard from '../../../components/cards/BookingCard.jsx';
import Badge from '../../../components/common/Badge.jsx';
import Button from '../../../components/common/Button.jsx';
import Loader from '../../../components/common/Loader.jsx';
import Modal from '../../../components/common/Modal.jsx';
import Pagination from '../../../components/common/Pagination.jsx';
import { bookingService } from '../../../services/bookingService.js';
import { paymentService } from '../../../services/paymentService.js';
import { cancelDemoBooking, getDemoBookings } from '../../../utils/clientStore.js';
import { PAYMENT_STATUS_TONE } from '../../../utils/constants.js';
import { formatCurrency } from '../../../utils/formatCurrency.js';
import { formatDate, formatTime } from '../../../utils/formatDate.js';

const TABS = [
  ['UPCOMING', 'Upcoming'],
  ['COMPLETED', 'Completed'],
  ['CANCELLED', 'Cancelled'],
  ['EXPIRED', 'Expired'],
];

export default function MyBookings() {
  const [tab, setTab] = useState('UPCOMING');
  const [page, setPage] = useState(0);
  const [data, setData] = useState({ items: [], totalPages: 0, totalItems: 0 });
  const [loading, setLoading] = useState(true);
  const [authRequired, setAuthRequired] = useState(false);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [refundResult, setRefundResult] = useState(null);
  const [feedback, setFeedback] = useState('');

  const [expandedPayments, setExpandedPayments] = useState({}); // { [bookingId]: PaymentResponse[] | 'loading' }

  const filterForTab = useCallback((items, activeTab) => {
    const nowMs = Date.now();
    if (activeTab === 'UPCOMING') {
      return items.filter(
        (b) =>
          (b.bookingStatus === 'CONFIRMED' || b.bookingStatus === 'PENDING') &&
          new Date(b.endTime).getTime() > nowMs
      );
    }
    if (activeTab === 'COMPLETED') {
      return items.filter(
        (b) =>
          b.bookingStatus === 'COMPLETED' ||
          (b.bookingStatus === 'CONFIRMED' && new Date(b.endTime).getTime() <= nowMs)
      );
    }
    return items.filter((b) => b.bookingStatus === activeTab);
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setAuthRequired(false);
    try {
      // Fetch UPCOMING/COMPLETED broadly so recently ended CONFIRMED slots land in Completed immediately
      const statusParam = tab === 'UPCOMING' || tab === 'COMPLETED' ? '' : tab;
      const res = await bookingService.my({ status: statusParam, page, size: 20 });
      const liveItems = res?.items || [];
      setData({
        ...res,
        items: filterForTab(liveItems, tab),
      });
    } catch (err) {
      if (err?.status === 401) {
        setAuthRequired(true);
        setData({ items: [], totalPages: 0, totalItems: 0 });
      } else {
        const demoItems = getDemoBookings();
        setData({
          items: filterForTab(demoItems, tab),
          totalPages: 0,
          totalItems: demoItems.length,
        });
      }
    } finally {
      setLoading(false);
    }
  }, [tab, page, filterForTab]);

  useEffect(() => {
    load();
    const sync = () => load();
    window.addEventListener('qc:bookings', sync);
    window.addEventListener('qc:auth-changed', sync);
    return () => {
      window.removeEventListener('qc:bookings', sync);
      window.removeEventListener('qc:auth-changed', sync);
    };
  }, [load]);

  async function togglePaymentHistory(booking) {
    const id = booking.bookingId;
    if (expandedPayments[id] && expandedPayments[id] !== 'loading') {
      setExpandedPayments((prev) => {
        const next = { ...prev };
        delete next[id];
        return next;
      });
      return;
    }

    if (booking.isDemo || String(id).startsWith('demo-')) {
      setExpandedPayments((prev) => ({
        ...prev,
        [id]: booking.transactionReference
          ? [
              {
                paymentId: `pay-${id}`,
                transactionReference: booking.transactionReference,
                paymentType: 'PAYMENT',
                paymentMethod: booking.paymentMethod || 'UPI',
                paymentProvider: booking.paymentProvider || 'Demo',
                amount: booking.finalAmount,
                paymentStatus: booking.paymentStatus === 'PAID' ? 'SUCCESS' : 'INITIATED',
                createdAt: booking.startTime,
              },
            ]
          : [],
      }));
      return;
    }

    setExpandedPayments((prev) => ({ ...prev, [id]: 'loading' }));
    try {
      const list = await paymentService.byBooking(id);
      setExpandedPayments((prev) => ({ ...prev, [id]: list || [] }));
    } catch {
      setExpandedPayments((prev) => ({ ...prev, [id]: [] }));
    }
  }

  async function confirmCancel(e) {
    e.preventDefault();
    if (!cancelTarget) return;
    setBusy(true);
    setFeedback('');
    setRefundResult(null);
    try {
      if (cancelTarget.isDemo || String(cancelTarget.bookingId).startsWith('demo-')) {
        cancelDemoBooking(cancelTarget.bookingId, reason.trim() || 'Cancelled by player');
        setFeedback('Demo booking cancelled.');
      } else {
        const res = await bookingService.cancel(
          cancelTarget.bookingId,
          reason.trim() || 'Cancelled by player'
        );
        // Full CancelBookingResult from backend
        setRefundResult(res);
        setFeedback(res?.message || 'Booking cancelled successfully.');
        window.dispatchEvent(new Event('qc:notifications'));
      }
      const cancelledId = cancelTarget.bookingId;
      setCancelTarget(null);
      setReason('');
      setExpandedPayments((prev) => {
        const next = { ...prev };
        delete next[cancelledId];
        return next;
      });
      setTab('CANCELLED');
      setPage(0);
      await load();
    } catch (err) {
      setFeedback(err.message || 'Could not cancel booking.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <PageShell
      wide
      title="My bookings"
      subtitle="Manage upcoming games, cancellations, and refund status (24–48 hours)."
    >
      {refundResult ? (
        <div className="animate-pop-in mb-5 rounded-2xl border border-[#bdd9c7] bg-[#eaf3ed] p-5 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-[#18422f]">Cancellation &amp; Refund Summary</h3>
            <button
              type="button"
              onClick={() => {
                setRefundResult(null);
                setFeedback('');
              }}
              className="cursor-pointer text-xs font-semibold text-[#18422f] hover:underline"
            >
              Dismiss
            </button>
          </div>
          <p className="text-sm text-[#111814]">{refundResult.message}</p>
          <div className="flex flex-wrap gap-3 pt-1 text-xs">
            <Badge tone={refundResult.refundStatus === 'INITIATED' ? 'amber' : 'gray'}>
              Refund Status: {refundResult.refundStatus}
            </Badge>
            <Badge tone="sage">Refund: {refundResult.refundPercentage}%</Badge>
            <Badge tone="sage">Amount: {formatCurrency(refundResult.refundAmount || 0)}</Badge>
            {refundResult.estimatedRefundWindow && (
              <Badge tone="blue">ETA: {refundResult.estimatedRefundWindow}</Badge>
            )}
          </div>
        </div>
      ) : (
        feedback && (
          <div className="mb-4 flex items-center justify-between gap-3 rounded-xl border border-[#c7dbd0] bg-[#eaf3ed] px-4 py-3 text-sm font-medium text-[#18422f]">
            <span>{feedback}</span>
            <button
              type="button"
              onClick={() => setFeedback('')}
              className="cursor-pointer text-xs font-bold hover:underline"
            >
              Dismiss
            </button>
          </div>
        )
      )}

      <div className="mb-5 flex flex-wrap gap-2">
        {TABS.map(([val, label]) => (
          <button
            key={val}
            type="button"
            onClick={() => {
              setPage(0);
              setTab(val);
            }}
            className={`cursor-pointer rounded-xl px-4 py-2 text-sm font-semibold transition active:scale-95 ${
              tab === val
                ? 'bg-[#18422f] text-white shadow-xs'
                : 'border border-[#e4e9e6] bg-white text-[#2c3631] hover:bg-[#f7faf8]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {loading ? (
        <Loader label="Loading your bookings..." />
      ) : authRequired ? (
        <div className="animate-fade-up surface-card flex flex-wrap items-center justify-center gap-2 px-6 py-11 text-sm text-[#66716b]">
          <span>Please sign in to view your real bookings.</span>
          <Link to="/login" className="font-bold text-[#18422f] hover:underline">
            Sign in →
          </Link>
        </div>
      ) : data.items.length === 0 ? (
        <div className="animate-fade-up surface-card flex flex-wrap items-center justify-center gap-1.5 px-6 py-11 text-sm text-[#66716b]">
          <span>No {tab.toLowerCase()} bookings yet.</span>
          <Link
            to="/user/explore"
            className="group inline-flex items-center gap-1 font-bold text-[#18422f] hover:underline"
          >
            <span>Explore venues</span>
            <span className="arrow-slide inline-block">→</span>
          </Link>
        </div>
      ) : (
        <>
          <div className="space-y-3">
            {data.items.map((b, idx) => {
              const payHistory = expandedPayments[b.bookingId];
              const isOpen = Boolean(payHistory);
              return (
                <div
                  key={b.bookingId}
                  className="animate-fade-up space-y-2"
                  style={{ animationDelay: `${idx * 40}ms` }}
                >
                  <BookingCard
                    booking={b}
                    actions={
                      <>
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => togglePaymentHistory(b)}
                        >
                          {isOpen ? 'Hide payments' : 'Payments / Refunds'}
                        </Button>
                        {b.bookingStatus === 'PENDING' && b.paymentStatus !== 'PAID' && (
                          <Link to={`/user/bookings/${b.bookingId}/checkout`}>
                            <Button size="sm">Pay now</Button>
                          </Link>
                        )}
                        {(b.bookingStatus === 'PENDING' || b.bookingStatus === 'CONFIRMED') && (
                          <Button
                            size="sm"
                            variant="dangerOutline"
                            onClick={() => {
                              setCancelTarget(b);
                              setReason('');
                            }}
                          >
                            Cancel
                          </Button>
                        )}
                      </>
                    }
                  />

                  {/* Expandable Payment & Refund Details (all backend fields rendered) */}
                  {isOpen && (
                    <div className="animate-pop-in surface-card space-y-2.5 bg-[#f7faf8] p-4 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="font-bold text-[#111814]">Payment &amp; Refund History</p>
                        {b.cancelledAt && (
                          <span className="text-[#66716b]">
                            Cancelled: {formatDate(b.cancelledAt)} · {formatTime(b.cancelledAt)}
                          </span>
                        )}
                      </div>
                      {b.cancellationReason && (
                        <p className="rounded-lg bg-[#fceeee] px-3 py-2 text-[#a33333]">
                          <strong>Reason:</strong> {b.cancellationReason}
                        </p>
                      )}
                      {payHistory === 'loading' ? (
                        <p className="text-[#66716b]">Loading transactions...</p>
                      ) : payHistory.length === 0 ? (
                        <p className="text-[#66716b]">No payment or refund records yet.</p>
                      ) : (
                        <div className="space-y-2">
                          {payHistory.map((p) => (
                            <div
                              key={p.paymentId}
                              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#e4e9e6] bg-white p-3"
                            >
                              <div className="space-y-0.5">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="font-mono font-bold text-[#111814]">
                                    {p.transactionReference}
                                  </span>
                                  <Badge tone={p.paymentType === 'REFUND' ? 'amber' : 'blue'}>
                                    {p.paymentType || 'PAYMENT'}
                                  </Badge>
                                </div>
                                <p className="text-[#66716b]">
                                  {p.paymentMethod}
                                  {p.paymentProvider ? ` · ${p.paymentProvider}` : ''}
                                  {p.createdAt
                                    ? ` · ${formatDate(p.createdAt)} ${formatTime(p.createdAt)}`
                                    : ''}
                                </p>
                                {p.paymentType === 'REFUND' && p.paymentStatus === 'INITIATED' && (
                                  <p className="font-medium text-[#8a5a10]">
                                    Processing — typically credited within 24–48 hours.
                                  </p>
                                )}
                                {p.paidAt && (
                                  <p className="text-[#5c6862]">
                                    Settled: {formatDate(p.paidAt)} · {formatTime(p.paidAt)}
                                  </p>
                                )}
                              </div>
                              <div className="flex items-center gap-2">
                                <span className="text-sm font-bold tabular-nums text-[#111814]">
                                  {p.paymentType === 'REFUND' ? '+' : ''}
                                  {formatCurrency(p.amount)}
                                </span>
                                <Badge tone={PAYMENT_STATUS_TONE[p.paymentStatus] || 'gray'}>
                                  {p.paymentStatus}
                                </Badge>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
          <Pagination
            page={page + 1}
            totalPages={data.totalPages}
            onChange={(next) => setPage(next - 1)}
          />
        </>
      )}

      <Modal
        open={Boolean(cancelTarget)}
        title="Cancel booking?"
        subtitle={cancelTarget?.bookingReference}
        onClose={() => setCancelTarget(null)}
        maxWidth="max-w-md"
      >
        <form onSubmit={confirmCancel} className="space-y-4">
          <p className="text-sm text-[#4f5b55]">
            Cancel your slot at <strong>{cancelTarget?.facilityName}</strong> ({cancelTarget?.courtName})?
          </p>
          <div className="rounded-xl border border-[#ecd8b0] bg-[#fcf4e6] p-3 text-xs leading-relaxed text-[#8a5a10]">
            <strong>Refund policy (if paid):</strong>
            <ul className="mt-1 list-disc space-y-0.5 pl-4">
              <li>≥ 24 hours before slot: <strong>100% refund</strong></li>
              <li>6 – 24 hours before slot: <strong>70% refund</strong></li>
              <li>&lt; 6 hours before slot: <strong>No refund</strong></li>
            </ul>
            <p className="mt-1">Approved refunds are initiated asynchronously and credited within <strong>24–48 hours</strong>.</p>
          </div>
          <input
            type="text"
            placeholder="Reason (optional)"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            className="w-full rounded-xl border border-[#e4e9e6] px-3.5 py-2.5 text-sm outline-none focus:border-[#18422f]"
          />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setCancelTarget(null)}>
              Keep booking
            </Button>
            <Button type="submit" variant="danger" disabled={busy}>
              {busy ? 'Cancelling...' : 'Confirm cancellation'}
            </Button>
          </div>
        </form>
      </Modal>
    </PageShell>
  );
}
