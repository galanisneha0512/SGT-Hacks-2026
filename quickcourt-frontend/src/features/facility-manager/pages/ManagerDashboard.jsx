import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import PageShell from '../../../components/common/PageShell.jsx';
import Badge from '../../../components/common/Badge.jsx';
import Button from '../../../components/common/Button.jsx';
import Loader from '../../../components/common/Loader.jsx';
import StatsCard from '../../admin/components/StatsCard.jsx';
import { useAuth } from '../../../hooks/useAuth.js';
import { managerService } from '../managerService.js';
import { BOOKING_STATUS_TONE, FACILITY_STATUS_TONE } from '../../../utils/constants.js';
import { formatCurrency } from '../../../utils/formatCurrency.js';
import { formatDate, formatTime } from '../../../utils/formatDate.js';

export default function ManagerDashboard() {
  const { user } = useAuth();
  const [facilities, setFacilities] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const userId = user?.userId;

  const load = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    setError('');
    try {
      const [facList, bookingRes, ownerAnalytics] = await Promise.all([
        managerService.facilities(userId),
        managerService.bookings({ page: 0, size: 20 }),
        managerService.analytics().catch(() => null),
      ]);
      setFacilities(facList || []);
      setBookings(bookingRes?.items || []);
      setAnalytics(ownerAnalytics);
    } catch (err) {
      setError(err.message || 'Failed to load dashboard');
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) return <Loader label="Loading your workspace..." />;

  const facStats = analytics?.facilities;
  const bookStats = analytics?.bookings;
  const revStats = analytics?.revenue;

  const totalFacilitiesCount = facStats?.totalFacilities ?? facilities.length;
  const approvedCount = facStats?.approved ?? facilities.filter((f) => f.approvalStatus === 'APPROVED').length;
  const pendingCount = facStats?.pending ?? facilities.filter((f) => f.approvalStatus === 'PENDING').length;
  const confirmedBookings = bookings.filter(
    (b) => b.bookingStatus === 'CONFIRMED' || b.bookingStatus === 'COMPLETED'
  );
  const totalBookingsCount = bookStats?.totalBookings ?? bookings.length;
  const confirmedOrDoneCount = bookStats
    ? (bookStats.confirmed ?? 0) + (bookStats.completed ?? 0)
    : confirmedBookings.length;
  const totalRevenue =
    revStats?.netRevenue ??
    confirmedBookings.reduce((sum, b) => sum + (Number(b.finalAmount) || 0), 0);
  const pendingRefunds = Number(revStats?.pendingRefunds ?? 0);

  return (
    <PageShell
      wide
      eyebrow="Owner Workspace"
      title={`Welcome, ${user?.fullName?.split(' ')[0] || 'Owner'}`}
      subtitle="Track your venues, manage courts, and stay on top of bookings."
      actions={
        <Link to="/manager/facilities/new">
          <Button>+ Add Facility</Button>
        </Link>
      }
    >
      {error && (
        <div className="mb-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatsCard
          label="My Facilities"
          value={totalFacilitiesCount}
          subtext={`${approvedCount} approved · ${pendingCount} pending`}
          icon="🏟️"
          accent="emerald"
        />
        <StatsCard
          label="Total Bookings"
          value={totalBookingsCount}
          subtext={`${confirmedOrDoneCount} confirmed or completed`}
          icon="📅"
          accent="sky"
        />
        <StatsCard
          label="Net Revenue"
          value={formatCurrency(totalRevenue)}
          subtext={
            pendingRefunds > 0
              ? `${formatCurrency(pendingRefunds)} pending refunds`
              : revStats
              ? `${formatCurrency(revStats.totalRefunded)} refunded`
              : 'From recent confirmed bookings'
          }
          icon="💰"
          accent="violet"
        />
        <StatsCard
          label="Pending Review"
          value={pendingCount}
          subtext="Awaiting admin approval"
          icon="⏳"
          accent={pendingCount > 0 ? 'amber' : 'emerald'}
        />
      </div>

      <div className="mt-6 grid gap-5 xl:grid-cols-12">
        <div className="surface-card p-6 xl:col-span-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">Your Venues</h2>
            <Link to="/manager/facilities" className="text-xs font-semibold text-brand-600 hover:underline">
              Manage all →
            </Link>
          </div>
          {facilities.length === 0 ? (
            <div className="rounded-xl bg-slate-50 p-6 text-center text-sm text-slate-500">
              No facilities yet.{' '}
              <Link to="/manager/facilities/new" className="font-semibold text-brand-600 hover:underline">
                Submit your first venue
              </Link>
              .
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {facilities.slice(0, 5).map((f) => (
                <div key={f.facilityId} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-900">{f.facilityName}</p>
                    <p className="text-xs text-slate-500">{f.city}, {f.state}</p>
                  </div>
                  <Badge tone={FACILITY_STATUS_TONE[f.approvalStatus] || 'gray'} dot>
                    {f.approvalStatus}
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="surface-card p-6 xl:col-span-7">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">Latest Bookings</h2>
            <Link to="/manager/bookings" className="text-xs font-semibold text-brand-600 hover:underline">
              View all →
            </Link>
          </div>
          {bookings.length === 0 ? (
            <p className="rounded-xl bg-slate-50 p-6 text-center text-sm text-slate-500">
              No bookings received yet.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {bookings.slice(0, 6).map((b) => (
                <div key={b.bookingId} className="flex flex-wrap items-center justify-between gap-3 py-3 text-xs">
                  <div>
                    <p className="font-semibold text-slate-900">
                      {b.facilityName} · <span className="text-brand-700">{b.courtName}</span>
                    </p>
                    <p className="text-slate-500">
                      {b.userName} · {formatDate(b.startTime)} · {formatTime(b.startTime)} – {formatTime(b.endTime)}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-bold text-slate-900 tabular-nums">
                      {formatCurrency(b.finalAmount)}
                    </span>
                    <Badge tone={BOOKING_STATUS_TONE[b.bookingStatus] || 'gray'} dot>
                      {b.bookingStatus}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </PageShell>
  );
}
