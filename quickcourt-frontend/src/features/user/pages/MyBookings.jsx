import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import PageShell from '../../../components/common/PageShell.jsx';
import BookingCard from '../../../components/cards/BookingCard.jsx';
import Button from '../../../components/common/Button.jsx';
import Loader from '../../../components/common/Loader.jsx';
import Modal from '../../../components/common/Modal.jsx';
import Pagination from '../../../components/common/Pagination.jsx';
import { bookingService } from '../../../services/bookingService.js';
import { cancelDemoBooking, getDemoBookings } from '../../../utils/clientStore.js';

const TABS = [
  ['UPCOMING', 'Upcoming'],
  ['COMPLETED', 'Completed'],
  ['CANCELLED', 'Cancelled'],
];

export default function MyBookings() {
  const [tab, setTab] = useState('UPCOMING');
  const [page, setPage] = useState(0);
  const [data, setData] = useState({ items: [], totalPages: 0, totalItems: 0 });
  const [loading, setLoading] = useState(true);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const statusParam = tab === 'UPCOMING' ? '' : tab;
      const res = await bookingService.my({ status: statusParam, page, size: 10 });
      const liveItems = res?.items || [];
      const demoItems = getDemoBookings();
      const merged = liveItems.length > 0 ? liveItems : demoItems;
      setData({
        ...res,
        items:
          tab === 'UPCOMING'
            ? merged.filter((b) => b.bookingStatus === 'CONFIRMED' || b.bookingStatus === 'PENDING')
            : merged.filter((b) => b.bookingStatus === tab),
      });
    } catch {
      const demoItems = getDemoBookings();
      setData({
        items:
          tab === 'UPCOMING'
            ? demoItems.filter((b) => b.bookingStatus === 'CONFIRMED' || b.bookingStatus === 'PENDING')
            : demoItems.filter((b) => b.bookingStatus === tab),
        totalPages: 0,
        totalItems: demoItems.length,
      });
    } finally {
      setLoading(false);
    }
  }, [tab, page]);

  useEffect(() => {
    load();
    const sync = () => load();
    window.addEventListener('qc:bookings', sync);
    return () => window.removeEventListener('qc:bookings', sync);
  }, [load]);

  async function confirmCancel(e) {
    e.preventDefault();
    if (!cancelTarget) return;
    setBusy(true);
    try {
      if (cancelTarget.isDemo || String(cancelTarget.bookingId).startsWith('demo-')) {
        cancelDemoBooking(cancelTarget.bookingId, reason.trim() || 'Cancelled by player');
        setFeedback('Demo booking cancelled.');
      } else {
        const res = await bookingService.cancel(
          cancelTarget.bookingId,
          reason.trim() || 'Cancelled by player'
        );
        setFeedback(res?.message || 'Booking cancelled successfully.');
      }
      setCancelTarget(null);
      setReason('');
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
      subtitle="Manage upcoming games and see your booking history."
    >
      {feedback && (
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
      ) : data.items.length === 0 ? (
        <div className="animate-fade-up surface-card flex flex-wrap items-center justify-center gap-1.5 px-6 py-11 text-sm text-[#66716b]">
          <span>No {tab.toLowerCase()} bookings yet.</span>
          <Link to="/user/explore" className="group inline-flex items-center gap-1 font-bold text-[#18422f] hover:underline">
            <span>Explore venues</span>
            <span className="arrow-slide inline-block">→</span>
          </Link>
        </div>
      ) : (
        <>
          <div className="space-y-3">
            {data.items.map((b, idx) => (
              <div
                key={b.bookingId}
                className="animate-fade-up"
                style={{ animationDelay: `${idx * 40}ms` }}
              >
                <BookingCard
                  booking={b}
                  actions={
                    <>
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
              </div>
            ))}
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
              {busy ? 'Cancelling...' : 'Cancel booking'}
            </Button>
          </div>
        </form>
      </Modal>
    </PageShell>
  );
}
