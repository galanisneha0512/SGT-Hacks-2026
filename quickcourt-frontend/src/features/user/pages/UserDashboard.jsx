import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import PageShell from '../../../components/common/PageShell.jsx';
import BookingCard from '../../../components/cards/BookingCard.jsx';
import Button from '../../../components/common/Button.jsx';
import Loader from '../../../components/common/Loader.jsx';
import StatsCard from '../../admin/components/StatsCard.jsx';
import { useAuth } from '../../../hooks/useAuth.js';
import { bookingService } from '../../../services/bookingService.js';
import { notificationService } from '../../../services/notificationService.js';
import { facilityService } from '../../facilities/facilityService.js';

export default function UserDashboard() {
  const { user } = useAuth();
  const [bookings, setBookings] = useState([]);
  const [sports, setSports] = useState([]);
  const [unread, setUnread] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      try {
        const [bRes, nRes, sRes] = await Promise.all([
          bookingService.my({ page: 0, size: 5 }),
          notificationService.unreadCount().catch(() => ({ unreadCount: 0 })),
          facilityService.sports().catch(() => []),
        ]);
        if (!active) return;
        setBookings(bRes?.items || []);
        setUnread(nRes?.unreadCount || 0);
        setSports(sRes || []);
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  if (loading) return <Loader label="Loading your dashboard..." />;

  const activeBookings = bookings.filter(
    (b) => b.bookingStatus === 'CONFIRMED' || b.bookingStatus === 'PENDING'
  ).length;
  const unpaidCount = bookings.filter(
    (b) => b.bookingStatus === 'PENDING' && b.paymentStatus !== 'PAID'
  ).length;

  return (
    <PageShell
      eyebrow="Player Dashboard"
      title={`Hey, ${user?.fullName?.split(' ')[0] || 'Player'}`}
      subtitle="Ready for your next game? Manage upcoming reservations or explore new courts."
      actions={
        <Link to="/user/explore">
          <Button>Explore Venues →</Button>
        </Link>
      }
    >
      <div className="grid gap-4 sm:grid-cols-3">
        <StatsCard
          label="Active Bookings"
          value={activeBookings}
          subtext="Confirmed or awaiting payment"
          icon="📅"
          accent="emerald"
        />
        <StatsCard
          label="Pending Payments"
          value={unpaidCount}
          subtext="Complete checkout to lock slots"
          icon="💳"
          accent={unpaidCount > 0 ? 'amber' : 'sky'}
        />
        <StatsCard
          label="Unread Alerts"
          value={unread}
          subtext="Booking & payment notifications"
          icon="🔔"
          accent="violet"
        />
      </div>

      {sports.length > 0 && (
        <div className="surface-card mt-6 p-5">
          <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-500">
            Quick Browse by Sport
          </p>
          <div className="flex flex-wrap gap-2">
            {sports.map((s) => (
              <Link
                key={s.sportId}
                to={`/user/explore?sport=${encodeURIComponent(s.sportName)}`}
                className="rounded-full border border-slate-200 bg-slate-50 px-4 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-brand-400 hover:bg-brand-50 hover:text-brand-700"
              >
                {s.sportName}
              </Link>
            ))}
          </div>
        </div>
      )}

      <div className="mt-6">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900">Recent Bookings</h2>
          <Link to="/user/bookings" className="text-sm font-semibold text-brand-600 hover:underline">
            View all →
          </Link>
        </div>

        {bookings.length === 0 ? (
          <div className="surface-card p-8 text-center">
            <p className="text-sm text-slate-500">You haven&apos;t booked a court yet.</p>
            <Link to="/user/explore" className="mt-4 inline-block">
              <Button>Find a Court</Button>
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            {bookings.map((b) => (
              <BookingCard
                key={b.bookingId}
                booking={b}
                actions={
                  b.bookingStatus === 'PENDING' && b.paymentStatus !== 'PAID' ? (
                    <Link to={`/user/bookings/${b.bookingId}/checkout`}>
                      <Button size="sm">Pay Now</Button>
                    </Link>
                  ) : null
                }
              />
            ))}
          </div>
        )}
      </div>
    </PageShell>
  );
}
