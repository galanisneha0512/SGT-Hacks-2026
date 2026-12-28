import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import PageShell from '../../../components/common/PageShell.jsx';
import Badge from '../../../components/common/Badge.jsx';
import Button from '../../../components/common/Button.jsx';
import Loader from '../../../components/common/Loader.jsx';
import { bookingService } from '../../../services/bookingService.js';
import { paymentService } from '../../../services/paymentService.js';
import { BOOKING_STATUS_TONE, PAYMENT_STATUS_TONE } from '../../../utils/constants.js';
import { formatCurrency } from '../../../utils/formatCurrency.js';
import { formatDate, formatTime } from '../../../utils/formatDate.js';

const METHODS = [
  ['UPI', 'UPI', 'Google Pay, PhonePe, Paytm'],
  ['CARD', 'Card', 'Credit or Debit card'],
  ['CASH', 'Pay at Venue', 'Cash settlement'],
  ['OTHER', 'Other', 'Net banking / wallet'],
];

export default function BookingCheckout() {
  const { bookingId } = useParams();
  const [booking, setBooking] = useState(null);
  const [payments, setPayments] = useState([]);
  const [method, setMethod] = useState('UPI');
  const [provider, setProvider] = useState('');
  const [loading, setLoading] = useState(true);
  const [paying, setPaying] = useState(false);
  const [error, setError] = useState('');
  const [receipt, setReceipt] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [b, p] = await Promise.all([
        bookingService.get(bookingId),
        paymentService.byBooking(bookingId).catch(() => []),
      ]);
      setBooking(b);
      setPayments(p || []);
    } catch (err) {
      setError(err.message || 'Could not load booking');
    } finally {
      setLoading(false);
    }
  }, [bookingId]);

  useEffect(() => {
    load();
  }, [load]);

  async function payNow(e) {
    e.preventDefault();
    setPaying(true);
    setError('');
    try {
      const res = await paymentService.process(bookingId, {
        paymentMethod: method,
        paymentProvider: provider.trim() || method,
      });
      setReceipt(res);
      await load();
    } catch (err) {
      setError(err.message || 'Payment failed');
    } finally {
      setPaying(false);
    }
  }

  if (loading) return <Loader label="Loading checkout..." />;

  if (!booking) {
    return (
      <PageShell title="Checkout">
        <div className="surface-card p-6 space-y-4">
          <p className="text-sm text-rose-600">{error || 'Booking not found.'}</p>
          <Link to="/user/bookings">
            <Button variant="secondary">← Back to My Bookings</Button>
          </Link>
        </div>
      </PageShell>
    );
  }

  const isPaid = booking.paymentStatus === 'PAID' || booking.bookingStatus === 'CONFIRMED';

  return (
    <PageShell
      eyebrow="Checkout"
      title={`Booking ${booking.bookingReference}`}
      subtitle={`${booking.facilityName} · ${booking.courtName}`}
      actions={
        <Link to="/user/bookings">
          <Button variant="secondary">← My Bookings</Button>
        </Link>
      }
    >
      {error && (
        <div className="mb-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-7">
          {isPaid || receipt?.paymentStatus === 'SUCCESS' ? (
            <div className="surface-card border-emerald-200 bg-emerald-50/70 p-8 text-center space-y-3">
              <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-emerald-600 text-2xl text-white">
                ✓
              </div>
              <h2 className="text-xl font-bold text-emerald-900">Booking Confirmed!</h2>
              <p className="text-sm text-emerald-800">
                Your payment has been recorded and your court slot is locked in.
              </p>
              {receipt?.transactionReference && (
                <p className="font-mono text-xs text-emerald-700">
                  Transaction Ref: {receipt.transactionReference}
                </p>
              )}
              <div className="flex justify-center gap-3 pt-3">
                <Link to="/user/bookings">
                  <Button>View My Bookings</Button>
                </Link>
                <Link to="/user/explore">
                  <Button variant="secondary">Explore More</Button>
                </Link>
              </div>
            </div>
          ) : (
            <form onSubmit={payNow} className="surface-card p-6 space-y-5">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Choose Payment Method</h2>
                <p className="text-xs text-slate-500">Select how you&apos;d like to complete this reservation</p>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                {METHODS.map(([val, title, desc]) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setMethod(val)}
                    className={`cursor-pointer rounded-xl border p-4 text-left transition ${
                      method === val
                        ? 'border-brand-600 bg-brand-50 ring-1 ring-brand-500'
                        : 'border-slate-200 bg-white hover:bg-slate-50'
                    }`}
                  >
                    <p className="text-sm font-bold text-slate-900">{title}</p>
                    <p className="text-xs text-slate-500">{desc}</p>
                  </button>
                ))}
              </div>

              <label className="block space-y-1.5">
                <span className="text-sm font-medium text-slate-700">Provider (optional)</span>
                <input
                  type="text"
                  maxLength={100}
                  placeholder={method === 'UPI' ? 'e.g. GPay / PhonePe' : 'e.g. Visa / HDFC'}
                  value={provider}
                  onChange={(e) => setProvider(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
                />
              </label>

              <Button type="submit" className="w-full py-3" disabled={paying}>
                {paying ? 'Processing payment...' : `Pay ${formatCurrency(booking.finalAmount)}`}
              </Button>
            </form>
          )}

          {payments.length > 0 && (
            <div className="surface-card p-5 space-y-3">
              <h3 className="text-sm font-bold text-slate-900">Transaction Attempts</h3>
              {payments.map((p) => (
                <div key={p.paymentId} className="flex items-center justify-between border-t border-slate-100 pt-3 text-xs">
                  <div>
                    <p className="font-mono font-semibold text-slate-800">{p.transactionReference}</p>
                    <p className="text-slate-500">{p.paymentMethod} · {formatDate(p.createdAt)}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold tabular-nums">{formatCurrency(p.amount)}</span>
                    <Badge tone={PAYMENT_STATUS_TONE[p.paymentStatus] || 'gray'}>
                      {p.paymentStatus}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-5">
          <div className="surface-card p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">Order Summary</h3>
              <Badge tone={BOOKING_STATUS_TONE[booking.bookingStatus] || 'gray'} dot>
                {booking.bookingStatus}
              </Badge>
            </div>
            <dl className="space-y-2.5 border-y border-slate-100 py-4 text-sm">
              <div className="flex justify-between">
                <dt className="text-slate-500">Venue</dt>
                <dd className="font-semibold text-slate-900">{booking.facilityName}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Court</dt>
                <dd className="font-semibold text-slate-900">{booking.courtName}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Date</dt>
                <dd className="font-semibold text-slate-900">{formatDate(booking.startTime)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Time</dt>
                <dd className="font-semibold text-slate-900">
                  {formatTime(booking.startTime)} – {formatTime(booking.endTime)}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Base amount</dt>
                <dd className="tabular-nums">{formatCurrency(booking.baseAmount)}</dd>
              </div>
              {Number(booking.discountAmount) > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <dt>Discount</dt>
                  <dd className="tabular-nums">-{formatCurrency(booking.discountAmount)}</dd>
                </div>
              )}
            </dl>
            <div className="flex items-center justify-between">
              <span className="font-semibold text-slate-700">Total Payable</span>
              <span className="text-2xl font-bold text-slate-900 tabular-nums">
                {formatCurrency(booking.finalAmount)}
              </span>
            </div>
          </div>
        </div>
      </div>
    </PageShell>
  );
}
