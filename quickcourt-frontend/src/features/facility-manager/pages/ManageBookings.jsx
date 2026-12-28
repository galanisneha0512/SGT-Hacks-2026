import { useCallback, useEffect, useState } from 'react';
import PageShell from '../../../components/common/PageShell.jsx';
import BookingCard from '../../../components/cards/BookingCard.jsx';
import Button from '../../../components/common/Button.jsx';
import Loader from '../../../components/common/Loader.jsx';
import Pagination from '../../../components/common/Pagination.jsx';
import EmptyState from '../../../components/common/EmptyState.jsx';
import { useAuth } from '../../../hooks/useAuth.js';
import { managerService } from '../managerService.js';
import { bookingService } from '../../../services/bookingService.js';

export default function ManageBookings() {
  const { user } = useAuth();
  const [facilities, setFacilities] = useState([]);
  const [facilityId, setFacilityId] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(0);
  const [data, setData] = useState({ items: [], totalPages: 0, totalItems: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    if (!user?.userId) return;
    managerService
      .facilities(user.userId)
      .then((list) => setFacilities(list || []))
      .catch(() => setFacilities([]));
  }, [user?.userId]);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await managerService.bookings({ facilityId, status, page, size: 10 });
      setData(res || { items: [], totalPages: 0, totalItems: 0 });
    } catch (err) {
      setError(err.message || 'Failed to load bookings');
    } finally {
      setLoading(false);
    }
  }, [facilityId, status, page]);

  useEffect(() => {
    load();
  }, [load]);

  async function cancelBooking(bookingId) {
    setError('');
    setNotice('');
    try {
      const res = await bookingService.cancel(bookingId, 'Cancelled by facility owner');
      setNotice(res?.message || 'Booking cancelled successfully.');
      await load();
    } catch (err) {
      setError(err.message || 'Failed to cancel booking');
    }
  }

  return (
    <PageShell
      wide
      eyebrow="Owner Workspace"
      title="Venue Bookings"
      subtitle="View all player reservations across your sports facilities."
      actions={
        <Button variant="secondary" onClick={load}>
          ↻ Refresh
        </Button>
      }
    >
      <div className="surface-card mb-5 flex flex-wrap items-center gap-3 p-4">
        <select
          value={facilityId}
          onChange={(e) => {
            setPage(0);
            setFacilityId(e.target.value);
          }}
          className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm outline-none focus:border-brand-500"
        >
          <option value="">All facilities</option>
          {facilities.map((f) => (
            <option key={f.facilityId} value={f.facilityId}>
              {f.facilityName}
            </option>
          ))}
        </select>
        <select
          value={status}
          onChange={(e) => {
            setPage(0);
            setStatus(e.target.value);
          }}
          className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm outline-none focus:border-brand-500"
        >
          <option value="">All statuses</option>
          <option value="CONFIRMED">Confirmed</option>
          <option value="PENDING">Pending</option>
          <option value="COMPLETED">Completed</option>
          <option value="CANCELLED">Cancelled</option>
        </select>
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
          description="Player bookings for your venues will show up here."
        />
      ) : (
        <>
          <div className="space-y-3">
            {data.items.map((b) => (
              <BookingCard
                key={b.bookingId}
                booking={b}
                actions={
                  (b.bookingStatus === 'PENDING' || b.bookingStatus === 'CONFIRMED') && (
                    <Button
                      size="sm"
                      variant="dangerOutline"
                      onClick={() => cancelBooking(b.bookingId)}
                    >
                      Cancel
                    </Button>
                  )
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
    </PageShell>
  );
}
