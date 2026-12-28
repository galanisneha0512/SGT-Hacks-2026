import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import PageShell from '../../../components/common/PageShell.jsx';
import BookingCard from '../../../components/cards/BookingCard.jsx';
import Button from '../../../components/common/Button.jsx';
import Loader from '../../../components/common/Loader.jsx';
import Modal from '../../../components/common/Modal.jsx';
import Pagination from '../../../components/common/Pagination.jsx';
import EmptyState from '../../../components/common/EmptyState.jsx';
import { bookingService } from '../../../services/bookingService.js';

const FILTERS = ['', 'CONFIRMED', 'PENDING', 'COMPLETED', 'CANCELLED'];

export default function MyBookings() {
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(0);
  const [data, setData] = useState({ items: [], totalPages: 0, totalItems: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [cancelTarget, setCancelTarget] = useState(null);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await bookingService.my({ status, page, size: 10 });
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

  async function confirmCancel(e) {
    e.preventDefault();
    if (!cancelTarget) return;
    setBusy(true);
    setError('');
    try {
      await bookingService.cancel(cancelTarget.bookingId, reason.trim() || 'Cancelled by player');
      setCancelTarget(null);
      setReason('');
      await load();
    } catch (err) {
      setError(err.message || 'Failed to cancel booking');
    } finally {
      setBusy(false);
    }
  }

  return (
    <PageShell
      eyebrow="Reservations"
      title="My Bookings"
      subtitle="View your upcoming and past court reservations."
      actions={
        <Link to="/user/explore">
          <Button>+ Book a Court</Button>
        </Link>
      }
    >
      <div className="mb-5 flex flex-wrap gap-1.5">
        {FILTERS.map((st) => (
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

      {error && (
        <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {loading ? (
        <Loader label="Loading your bookings..." />
      ) : data.items.length === 0 ? (
        <EmptyState
          icon="📅"
          title="No bookings yet"
          description="Explore approved venues and reserve your first court slot."
          action={
            <Link to="/user/explore">
              <Button>Explore Venues</Button>
            </Link>
          }
        />
      ) : (
        <>
          <div className="space-y-3">
            {data.items.map((b) => (
              <BookingCard
                key={b.bookingId}
                booking={b}
                actions={
                  <>
                    {b.bookingStatus === 'PENDING' && b.paymentStatus !== 'PAID' && (
                      <Link to={`/user/bookings/${b.bookingId}/checkout`}>
                        <Button size="sm">Pay Now</Button>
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
          <p className="text-sm text-slate-600">
            Cancel your slot at <strong>{cancelTarget?.facilityName}</strong> ({cancelTarget?.courtName})?
          </p>
          <input
            type="text"
            placeholder="Reason (optional)"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-brand-500"
          />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setCancelTarget(null)}>
              Keep Booking
            </Button>
            <Button type="submit" variant="danger" disabled={busy}>
              {busy ? 'Cancelling...' : 'Cancel Booking'}
            </Button>
          </div>
        </form>
      </Modal>
    </PageShell>
  );
}
