import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import PageShell from '../../../components/common/PageShell.jsx';
import Badge from '../../../components/common/Badge.jsx';
import Button from '../../../components/common/Button.jsx';
import Loader from '../../../components/common/Loader.jsx';
import { IconWhatsApp } from '../../../components/common/Icons.jsx';
import { bookingService } from '../../../services/bookingService.js';
import { paymentService } from '../../../services/paymentService.js';
import {
  getDemoBookingById,
  getSavedWhatsAppPhone,
  setSavedWhatsAppPhone,
  updateDemoBooking,
} from '../../../utils/clientStore.js';
import {
  REMINDER_OPTIONS,
  buildWhatsAppReminderUrl,
  formatDisplayPhone,
  getReminderLabel,
  normalizePhoneForWhatsApp,
} from '../../../utils/whatsapp.js';
import { BOOKING_STATUS_TONE, PAYMENT_STATUS_TONE } from '../../../utils/constants.js';
import { formatCurrency } from '../../../utils/formatCurrency.js';
import { formatDate, formatTime } from '../../../utils/formatDate.js';

const METHODS = [
  ['UPI', 'UPI', 'GPay, PhonePe, Paytm, BHIM', 'Instant'],
  ['CARD', 'Credit / Debit Card', 'Visa, Mastercard, RuPay', 'Instant'],
  ['OTHER', 'Net Banking', 'HDFC, ICICI, SBI, Axis', 'Online'],
  ['CASH', 'Cash at Venue', 'Pay at reception before play', 'Offline'],
];

const UPI_APPS = ['GPay', 'PhonePe', 'Paytm', 'BHIM'];
const BANKS = ['HDFC Bank', 'ICICI Bank', 'State Bank of India', 'Axis Bank', 'Kotak Mahindra'];

export default function BookingCheckout() {
  const { bookingId } = useParams();
  const location = useLocation();
  const isDemo = String(bookingId).startsWith('demo-');

  const [booking, setBooking] = useState(null);
  const [payments, setPayments] = useState([]);
  const [method, setMethod] = useState(() => location.state?.preferredMethod || 'UPI');
  const [upiApp, setUpiApp] = useState('GPay');
  const [upiId, setUpiId] = useState('');
  const [card, setCard] = useState({ name: '', number: '', expiry: '', cvv: '' });
  const [bank, setBank] = useState(BANKS[0]);
  const [promo, setPromo] = useState('');
  const [appliedPromo, setAppliedPromo] = useState(null);
  const [promoError, setPromoError] = useState('');
  const [waNumber, setWaNumber] = useState(() => {
    const existing = getSavedWhatsAppPhone();
    const digits = existing.replace(/\D/g, '');
    return digits.length > 10 && digits.startsWith('91') ? digits.slice(2) : digits.slice(-10);
  });
  const [reminderLead, setReminderLead] = useState(60);

  const [loading, setLoading] = useState(true);
  const [paying, setPaying] = useState(false);
  const [error, setError] = useState('');
  const [receipt, setReceipt] = useState(null);
  const [secondsLeft, setSecondsLeft] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    if (isDemo) {
      const demo = getDemoBookingById(bookingId);
      setBooking(demo);
      setPayments(
        demo?.transactionReference
          ? [
              {
                paymentId: `pay-${demo.bookingId}`,
                transactionReference: demo.transactionReference,
                paymentMethod: demo.paymentMethod || 'UPI',
                paymentStatus: demo.paymentStatus === 'PAID' ? 'SUCCESS' : 'INITIATED',
                amount: demo.finalAmount,
                createdAt: new Date().toISOString(),
              },
            ]
          : []
      );
      setLoading(false);
      return;
    }

    try {
      const [b, p] = await Promise.all([
        bookingService.get(bookingId),
        paymentService.byBooking(bookingId).catch(() => []),
      ]);
      let waMeta = {};
      try {
        waMeta = JSON.parse(localStorage.getItem(`qc_wa_booking_${bookingId}`) || '{}');
      } catch {
        waMeta = {};
      }
      setBooking({ ...b, ...waMeta });
      setPayments(p || []);
    } catch (err) {
      setError(err.message || 'Could not load booking');
    } finally {
      setLoading(false);
    }
  }, [bookingId, isDemo]);

  useEffect(() => {
    load();
  }, [load]);

  // 5-minute countdown driven by backend booking.createdAt (survives page refresh)
  useEffect(() => {
    if (!booking || booking.bookingStatus !== 'PENDING' || booking.paymentStatus === 'PAID') {
      setSecondsLeft(null);
      return;
    }

    const HOLD_MS = 5 * 60 * 1000;
    const createdMs = booking.createdAt ? new Date(booking.createdAt).getTime() : NaN;
    const expiresAt = Number.isFinite(createdMs) ? createdMs + HOLD_MS : Date.now() + HOLD_MS;

    const tick = () => {
      const remaining = Math.max(0, Math.ceil((expiresAt - Date.now()) / 1000));
      setSecondsLeft(remaining);
      return remaining;
    };

    const initial = tick();
    if (initial <= 0) {
      if (!isDemo) load();
      return;
    }

    const timer = setInterval(() => {
      const rem = tick();
      if (rem <= 0) {
        clearInterval(timer);
        if (!isDemo) load();
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [booking?.bookingId, booking?.bookingStatus, booking?.paymentStatus, booking?.createdAt, isDemo, load]);

  const baseAmount = Number(booking?.baseAmount ?? booking?.finalAmount ?? 0);
  const promoDiscount = appliedPromo
    ? appliedPromo.type === 'PERCENT'
      ? Math.round((baseAmount * appliedPromo.value) / 100)
      : Math.min(appliedPromo.value, baseAmount)
    : Number(booking?.discountAmount || 0);
  const payableAmount = Math.max(0, baseAmount - promoDiscount);

  function applyPromoCode() {
    setPromoError('');
    const code = promo.trim().toUpperCase();
    if (!code) return;
    if (code === 'PLAY10') {
      setAppliedPromo({ code, type: 'PERCENT', value: 10, label: '10% off (PLAY10)' });
    } else if (code === 'FIRST100') {
      setAppliedPromo({ code, type: 'FLAT', value: 100, label: '₹100 off (FIRST100)' });
    } else {
      setPromoError('Invalid code. Try PLAY10 or FIRST100.');
    }
  }

  function formatCardNumber(val) {
    return val.replace(/\D/g, '').slice(0, 16).replace(/(.{4})/g, '$1 ').trim();
  }

  function formatExpiry(val) {
    const digits = val.replace(/\D/g, '').slice(0, 4);
    if (digits.length <= 2) return digits;
    return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  }

  async function payNow(e) {
    e.preventDefault();
    setError('');

    if (method === 'UPI' && upiId.trim() && !upiId.includes('@')) {
      setError('Please enter a valid UPI ID (for example: name@okaxis).');
      return;
    }
    if (method === 'CARD') {
      const digits = card.number.replace(/\D/g, '');
      if (digits.length < 12) {
        setError('Please enter a valid card number.');
        return;
      }
      if (!card.name.trim() || card.expiry.length < 5 || card.cvv.length < 3) {
        setError('Please complete all card details.');
        return;
      }
    }

    const provider =
      method === 'UPI'
        ? `${upiApp}${upiId ? ` (${upiId.trim()})` : ''}`
        : method === 'CARD'
          ? `Card •••• ${card.number.replace(/\D/g, '').slice(-4)}`
          : method === 'OTHER'
            ? bank
            : 'Cash at Venue Reception';

    setPaying(true);

    if (isDemo && booking) {
      const isCash = method === 'CASH';
      const txnRef = `${isCash ? 'CASH' : method}-${Math.floor(1000000000 + Math.random() * 9000000000)}`;
      const waDigits = waNumber.replace(/\D/g, '');
      const waPhone = booking.whatsappPhone || (waDigits.length >= 10 ? formatDisplayPhone(waDigits, '+91') : '');
      if (waDigits.length >= 10) setSavedWhatsAppPhone(normalizePhoneForWhatsApp(waDigits, '+91'));
      setTimeout(() => {
        const updated = updateDemoBooking(bookingId, {
          bookingStatus: 'CONFIRMED',
          paymentStatus: isCash ? 'UNPAID' : 'PAID',
          paymentMethod: method,
          paymentProvider: provider,
          transactionReference: txnRef,
          baseAmount,
          discountAmount: promoDiscount,
          finalAmount: payableAmount,
          whatsappReminder: Boolean(waPhone || booking.whatsappReminder),
          whatsappPhone: waPhone,
          reminderLeadMinutes: booking.reminderLeadMinutes || reminderLead,
        });
        setBooking(updated);
        setReceipt({
          transactionReference: txnRef,
          paymentMethod: method,
          paymentProvider: provider,
          paymentStatus: isCash ? 'INITIATED' : 'SUCCESS',
          amount: payableAmount,
          isCash,
        });
        setPaying(false);
      }, 650);
      return;
    }

    try {
      const res = await paymentService.process(bookingId, {
        paymentMethod: method,
        paymentProvider: provider,
      });
      setReceipt({ ...res, isCash: method === 'CASH' });
      window.dispatchEvent(new Event('qc:notifications'));
      await load();
    } catch (err) {
      setError(err.message || 'Payment failed');
      // Sync live booking status immediately (e.g. PENDING -> EXPIRED)
      await load();
      window.dispatchEvent(new Event('qc:notifications'));
    } finally {
      setPaying(false);
    }
  }

  if (loading) return <Loader label="Loading payment checkout..." />;

  if (!booking) {
    return (
      <PageShell title="Checkout">
        <div className="surface-card space-y-4 p-6">
          <p className="text-sm text-[#a33333]">{error || 'Booking not found.'}</p>
          <Link to="/user/bookings">
            <Button variant="secondary">← Back to My bookings</Button>
          </Link>
        </div>
      </PageShell>
    );
  }

  const isTimerExpired = secondsLeft === 0;
  const isExpiredOrCancelled =
    booking.bookingStatus === 'EXPIRED' ||
    booking.bookingStatus === 'CANCELLED' ||
    (booking.bookingStatus === 'PENDING' && isTimerExpired);
  const isConfirmedDone =
    Boolean(receipt) ||
    booking.paymentStatus === 'PAID' ||
    (booking.paymentMethod === 'CASH' && booking.bookingStatus === 'CONFIRMED');

  const mm = secondsLeft !== null ? String(Math.floor(secondsLeft / 60)).padStart(2, '0') : '05';
  const ss = secondsLeft !== null ? String(secondsLeft % 60).padStart(2, '0') : '00';
  const timerPct = secondsLeft !== null ? Math.min(100, Math.max(0, (secondsLeft / 300) * 100)) : 100;
  const timerUrgent = secondsLeft !== null && secondsLeft <= 60;

  return (
    <PageShell
      wide
      eyebrow="Secure Checkout"
      title={`Payment · ${booking.bookingReference}`}
      subtitle={`${booking.facilityName} · ${booking.courtName}`}
      actions={
        <Link to="/user/bookings">
          <Button variant="secondary" size="sm">← My bookings</Button>
        </Link>
      }
    >
      {error && (
        <div className="animate-pop-in mb-5 rounded-xl border border-rose-200 bg-[#fceeee] px-4 py-3 text-sm text-[#a33333]">
          {error}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Payment Methods or Receipt */}
        <div className="min-w-0 space-y-5 lg:col-span-7">
          {isExpiredOrCancelled && !isConfirmedDone ? (
            <div className="animate-pop-in surface-card space-y-4 border-rose-200 bg-[#fceeee] p-8 text-center">
              <h2 className="text-xl font-bold text-[#a33333]">
                This booking is {isTimerExpired ? 'EXPIRED' : booking.bookingStatus}
              </h2>
              <p className="mx-auto max-w-md text-sm text-[#66716b]">
                {booking.cancellationReason ||
                  'The 5-minute payment window ended or this slot was confirmed in another booking.'}
              </p>
              <div className="flex flex-wrap justify-center gap-3 pt-2">
                <Link to="/user/bookings">
                  <Button variant="secondary">Check My Bookings</Button>
                </Link>
                <Link to="/user/explore">
                  <Button>Pick another slot →</Button>
                </Link>
              </div>
            </div>
          ) : isConfirmedDone ? (
            <div className="animate-pop-in surface-card space-y-4 border-[#bdd9c7] bg-[#eaf3ed] p-8 text-center">
              <div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-[#18422f] text-2xl font-bold text-white shadow-sm">
                ✓
              </div>
              <h2 className="text-2xl font-extrabold text-[#111814]">
                {receipt?.isCash || booking.paymentMethod === 'CASH'
                  ? 'Slot Reserved — Pay Cash at Venue'
                  : 'Payment Successful!'}
              </h2>
              <p className="mx-auto max-w-md text-sm text-[#4f5d55]">
                {receipt?.isCash || booking.paymentMethod === 'CASH'
                  ? `Show reference ${booking.bookingReference} at reception and pay ${formatCurrency(payableAmount)} in cash before your game.`
                  : `Your payment of ${formatCurrency(booking.finalAmount)} via ${receipt?.paymentMethod || booking.paymentMethod} is confirmed.`}
              </p>
              <div className="mx-auto inline-flex flex-wrap items-center justify-center gap-3 rounded-xl border border-[#cde2d6] bg-white px-4 py-2.5 text-xs">
                <span className="font-mono font-bold text-[#111814]">
                  Ref: {receipt?.transactionReference || booking.transactionReference || booking.bookingReference}
                </span>
                <Badge tone={booking.paymentStatus === 'PAID' ? 'green' : 'amber'}>
                  {booking.paymentStatus === 'PAID' ? 'PAID' : 'PAY AT VENUE'}
                </Badge>
              </div>
              <div className="flex flex-wrap justify-center gap-3 pt-3">
                <a
                  href={buildWhatsAppReminderUrl(booking)}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 rounded-xl bg-[#128C7E] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-[#0e7266]"
                >
                  <IconWhatsApp className="h-4 w-4" />
                  <span>Send WhatsApp reminder</span>
                </a>
                <Link to="/user/bookings">
                  <Button>View my bookings</Button>
                </Link>
                <Link to="/user/explore">
                  <Button variant="secondary">Book another court</Button>
                </Link>
              </div>
              {booking.whatsappPhone && (
                <p className="text-xs font-medium text-[#4f5d55]">
                  Reminder prepared for <strong>{booking.whatsappPhone}</strong> ({getReminderLabel(booking.reminderLeadMinutes || 60)})
                </p>
              )}
            </div>
          ) : (
            <form onSubmit={payNow} className="animate-fade-up surface-card space-y-5 p-4 sm:space-y-6 sm:p-6">
              {secondsLeft !== null && (
                <div
                  className={`rounded-2xl border p-3.5 transition-colors ${
                    timerUrgent
                      ? 'border-rose-300 bg-[#fceeee] text-[#a33333]'
                      : 'border-[#cde2d6] bg-[#eaf3ed] text-[#18422f]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs font-semibold">
                    <span>Complete payment to lock your slot</span>
                    <span className={`font-mono text-sm font-bold tabular-nums ${timerUrgent ? 'animate-pulse-soft' : ''}`}>
                      {mm}:{ss} left
                    </span>
                  </div>
                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/70">
                    <div
                      className={`h-full rounded-full transition-all duration-1000 ease-linear ${
                        timerUrgent ? 'bg-rose-600' : 'bg-[#18422f]'
                      }`}
                      style={{ width: `${timerPct}%` }}
                    />
                  </div>
                </div>
              )}

              <div>
                <h2 className="text-lg font-extrabold text-[#111814]">Select payment method</h2>
                <p className="text-xs text-[#66716b]">
                  Pay online via UPI, Card, Net Banking or reserve now and pay Cash at the venue.
                </p>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                {METHODS.map(([val, title, desc, tag]) => {
                  const active = method === val;
                  return (
                    <button
                      key={val}
                      type="button"
                      onClick={() => {
                        setMethod(val);
                        setError('');
                      }}
                      className={`play-card cursor-pointer rounded-2xl border p-4 text-left ${
                        active
                          ? 'border-[#18422f] bg-[#eaf3ed] ring-1 ring-[#18422f]'
                          : 'border-[#e4e9e6] bg-white hover:bg-[#f7faf8]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-extrabold text-[#111814]">{title}</span>
                        <Badge tone={active ? 'green' : 'gray'}>{tag}</Badge>
                      </div>
                      <p className="mt-1 text-xs text-[#66716b]">{desc}</p>
                    </button>
                  );
                })}
              </div>

              {/* Dynamic Method Form */}
              {method === 'UPI' && (
                <div className="animate-pop-in space-y-4 rounded-2xl border border-[#e4e9e6] bg-[#f7faf8] p-4">
                  <div className="flex flex-wrap gap-2">
                    {UPI_APPS.map((app) => (
                      <button
                        key={app}
                        type="button"
                        onClick={() => setUpiApp(app)}
                        className={`cursor-pointer rounded-xl border px-3.5 py-2 text-xs font-bold transition ${
                          upiApp === app
                            ? 'border-[#18422f] bg-[#18422f] text-white'
                            : 'border-[#e4e9e6] bg-white text-[#2c3631] hover:bg-[#eaf3ed]'
                        }`}
                      >
                        {app}
                      </button>
                    ))}
                  </div>
                  <label className="block space-y-1.5">
                    <span className="text-xs font-bold text-[#111814]">UPI ID (optional for demo)</span>
                    <input
                      type="text"
                      placeholder="yourname@okhdfcbank"
                      value={upiId}
                      onChange={(e) => setUpiId(e.target.value)}
                      className="w-full rounded-xl border border-[#e4e9e6] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#18422f]"
                    />
                  </label>
                </div>
              )}

              {method === 'CARD' && (
                <div className="animate-pop-in space-y-3 rounded-2xl border border-[#e4e9e6] bg-[#f7faf8] p-4">
                  <label className="block space-y-1.5">
                    <span className="text-xs font-bold text-[#111814]">Name on card</span>
                    <input
                      type="text"
                      placeholder="Alex Morgan"
                      value={card.name}
                      onChange={(e) => setCard((c) => ({ ...c, name: e.target.value }))}
                      className="w-full rounded-xl border border-[#e4e9e6] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#18422f]"
                    />
                  </label>
                  <label className="block space-y-1.5">
                    <span className="text-xs font-bold text-[#111814]">Card number</span>
                    <input
                      type="text"
                      inputMode="numeric"
                      placeholder="4532 8821 0094 1234"
                      value={card.number}
                      onChange={(e) => setCard((c) => ({ ...c, number: formatCardNumber(e.target.value) }))}
                      className="w-full rounded-xl border border-[#e4e9e6] bg-white px-3.5 py-2.5 font-mono text-sm outline-none focus:border-[#18422f]"
                    />
                  </label>
                  <div className="grid grid-cols-2 gap-3">
                    <label className="block space-y-1.5">
                      <span className="text-xs font-bold text-[#111814]">Expiry (MM/YY)</span>
                      <input
                        type="text"
                        placeholder="08/29"
                        value={card.expiry}
                        onChange={(e) => setCard((c) => ({ ...c, expiry: formatExpiry(e.target.value) }))}
                        className="w-full rounded-xl border border-[#e4e9e6] bg-white px-3.5 py-2.5 font-mono text-sm outline-none focus:border-[#18422f]"
                      />
                    </label>
                    <label className="block space-y-1.5">
                      <span className="text-xs font-bold text-[#111814]">CVV</span>
                      <input
                        type="password"
                        maxLength={4}
                        placeholder="•••"
                        value={card.cvv}
                        onChange={(e) => setCard((c) => ({ ...c, cvv: e.target.value.replace(/\D/g, '').slice(0, 4) }))}
                        className="w-full rounded-xl border border-[#e4e9e6] bg-white px-3.5 py-2.5 font-mono text-sm outline-none focus:border-[#18422f]"
                      />
                    </label>
                  </div>
                </div>
              )}

              {method === 'OTHER' && (
                <div className="animate-pop-in space-y-2.5 rounded-2xl border border-[#e4e9e6] bg-[#f7faf8] p-4">
                  <p className="text-xs font-bold text-[#111814]">Choose your bank</p>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {BANKS.map((b) => (
                      <button
                        key={b}
                        type="button"
                        onClick={() => setBank(b)}
                        className={`cursor-pointer rounded-xl border px-3 py-2 text-left text-xs font-semibold transition ${
                          bank === b
                            ? 'border-[#18422f] bg-[#18422f] text-white'
                            : 'border-[#e4e9e6] bg-white text-[#2c3631] hover:bg-[#eaf3ed]'
                        }`}
                      >
                        {b}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {method === 'CASH' && (
                <div className="animate-pop-in rounded-2xl border border-[#ecd8b0] bg-[#fcf4e6] p-4 text-xs leading-relaxed text-[#8a5a10]">
                  <p className="font-bold">Pay offline at the venue reception</p>
                  <p className="mt-1">
                    Your slot is locked immediately. Please arrive 10 minutes early and settle{' '}
                    <strong>{formatCurrency(payableAmount)}</strong> in cash at the front desk.
                  </p>
                </div>
              )}

              {/* WhatsApp Reminder Confirmation / Edit */}
              <div className="rounded-2xl border border-[#cde2d6] bg-[#f2f7f4] p-4 space-y-2.5">
                <div className="flex items-center gap-2">
                  <span className="grid h-7 w-7 place-items-center rounded-lg bg-[#25D366]/15 text-[#128C7E]">
                    <IconWhatsApp className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="text-xs font-extrabold text-[#111814]">WhatsApp booking reminder</p>
                    <p className="text-[11px] text-[#5c6862]">
                      {booking.whatsappPhone
                        ? `Ready for ${booking.whatsappPhone} · ${getReminderLabel(booking.reminderLeadMinutes || reminderLead)}`
                        : 'Add your WhatsApp number to get your booking reminder.'}
                    </p>
                  </div>
                </div>
                {!booking.whatsappPhone && (
                  <div className="grid gap-2 sm:grid-cols-2">
                    <input
                      type="tel"
                      inputMode="numeric"
                      maxLength={10}
                      placeholder="10-digit WhatsApp no."
                      value={waNumber}
                      onChange={(e) => setWaNumber(e.target.value.replace(/\D/g, '').slice(0, 10))}
                      className="rounded-xl border border-[#dce2de] bg-white px-3 py-2 text-xs font-semibold outline-none focus:border-[#18422f]"
                    />
                    <select
                      value={reminderLead}
                      onChange={(e) => setReminderLead(Number(e.target.value))}
                      className="rounded-xl border border-[#dce2de] bg-white px-3 py-2 text-xs font-medium outline-none focus:border-[#18422f]"
                    >
                      {REMINDER_OPTIONS.map((opt) => (
                        <option key={opt.minutes} value={opt.minutes}>
                          Remind {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              <Button type="submit" className="w-full py-3.5 text-sm" disabled={paying}>
                {paying
                  ? 'Processing...'
                  : method === 'CASH'
                    ? `Confirm & Pay ${formatCurrency(payableAmount)} Cash at Venue →`
                    : `Pay ${formatCurrency(payableAmount)} via ${method === 'OTHER' ? 'Net Banking' : method} →`}
              </Button>
            </form>
          )}

          {payments.length > 0 && (
            <div className="surface-card space-y-3 p-5">
              <h3 className="text-sm font-bold text-[#111814]">Payment history</h3>
              {payments.map((p) => (
                <div key={p.paymentId} className="flex items-center justify-between border-t border-[#eef2ef] pt-3 text-xs">
                  <div>
                    <p className="font-mono font-semibold text-[#111814]">{p.transactionReference}</p>
                    <p className="text-[#66716b]">
                      {p.paymentMethod} · {formatDate(p.createdAt)}
                    </p>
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

        {/* Right: Order Summary + Promo Code */}
        <div className="min-w-0 lg:col-span-5">
          <div className="surface-card sticky top-24 space-y-5 p-6">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-[#111814]">Order summary</h3>
              <Badge tone={BOOKING_STATUS_TONE[booking.bookingStatus] || 'gray'} dot>
                {booking.bookingStatus}
              </Badge>
            </div>

            <dl className="space-y-2.5 border-y border-[#eef2ef] py-4 text-sm">
              <div className="flex justify-between gap-2">
                <dt className="text-[#66716b]">Venue</dt>
                <dd className="text-right font-semibold text-[#111814]">{booking.facilityName}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[#66716b]">Court</dt>
                <dd className="text-right font-semibold text-[#111814]">{booking.courtName}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[#66716b]">Date</dt>
                <dd className="font-semibold text-[#111814]">{formatDate(booking.startTime)}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[#66716b]">Time</dt>
                <dd className="font-semibold text-[#111814]">
                  {formatTime(booking.startTime)} – {formatTime(booking.endTime)}
                </dd>
              </div>
              <div className="flex justify-between gap-2 pt-1">
                <dt className="text-[#66716b]">Court fee</dt>
                <dd className="tabular-nums font-medium">{formatCurrency(baseAmount)}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[#66716b]">Convenience fee</dt>
                <dd className="font-semibold text-[#18422f]">FREE</dd>
              </div>
              {promoDiscount > 0 && (
                <div className="flex justify-between gap-2 text-[#18422f]">
                  <dt className="font-medium">Discount {appliedPromo ? `(${appliedPromo.code})` : ''}</dt>
                  <dd className="font-bold tabular-nums">-{formatCurrency(promoDiscount)}</dd>
                </div>
              )}
            </dl>

            {/* Promo Code */}
            {!isConfirmedDone && (
              <div className="space-y-1.5">
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Promo code (PLAY10 / FIRST100)"
                    value={promo}
                    onChange={(e) => setPromo(e.target.value)}
                    className="flex-1 rounded-xl border border-[#e4e9e6] bg-white px-3 py-2 text-xs font-semibold uppercase outline-none focus:border-[#18422f]"
                  />
                  <Button variant="sage" size="sm" onClick={applyPromoCode}>
                    Apply
                  </Button>
                </div>
                {promoError && <p className="text-xs text-[#a33333]">{promoError}</p>}
                {appliedPromo && (
                  <p className="text-xs font-semibold text-[#18422f]">✓ {appliedPromo.label} applied!</p>
                )}
              </div>
            )}

            <div className="flex items-center justify-between pt-1">
              <span className="font-bold text-[#111814]">Total payable</span>
              <span className="text-2xl font-extrabold text-[#111814] tabular-nums">
                {formatCurrency(payableAmount)}
              </span>
            </div>
          </div>
        </div>
      </div>
    </PageShell>
  );
}
