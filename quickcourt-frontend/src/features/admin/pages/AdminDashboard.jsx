import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import PageShell from '../../../components/common/PageShell.jsx';
import Badge from '../../../components/common/Badge.jsx';
import Button from '../../../components/common/Button.jsx';
import Loader from '../../../components/common/Loader.jsx';
import StatsCard from '../components/StatsCard.jsx';
import { MonthlyBarChart, StatusDonutChart, HorizontalBarList } from '../components/AnalyticsChart.jsx';
import { adminService } from '../adminService.js';
import { BOOKING_STATUS_TONE, PAYMENT_STATUS_TONE } from '../../../utils/constants.js';
import { formatCurrency } from '../../../utils/formatCurrency.js';
import { formatDate } from '../../../utils/formatDate.js';

export default function AdminDashboard() {
  const [analytics, setAnalytics] = useState(null);
  const [pendingFacilities, setPendingFacilities] = useState([]);
  const [recentBookings, setRecentBookings] = useState([]);
  const [chartMetric, setChartMetric] = useState('bookings');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [stats, pending, bookings] = await Promise.all([
        adminService.analytics(),
        adminService.facilities({ status: 'PENDING', page: 0, size: 5 }),
        adminService.bookings({ page: 0, size: 5 }),
      ]);
      setAnalytics(stats);
      setPendingFacilities(pending?.items || []);
      setRecentBookings(bookings?.items || []);
    } catch (err) {
      setError(err.message || 'Failed to load admin dashboard');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) return <Loader label="Loading platform overview..." />;

  const users = analytics?.users || {};
  const facilities = analytics?.facilities || {};
  const bookings = analytics?.bookings || {};
  const revenue = analytics?.revenue || {};

  return (
    <PageShell
      wide
      eyebrow="Admin Console"
      title="Platform Overview"
      subtitle="Live metrics across users, venues, court bookings, and payments."
      actions={
        <>
          <Button variant="secondary" onClick={load}>
            ↻ Refresh
          </Button>
          <Link to="/admin/approvals">
            <Button>
              Review Queue
              {(facilities.pending || 0) > 0 && (
                <span className="ml-1 rounded-full bg-white/20 px-1.5 py-0.5 text-[11px]">
                  {facilities.pending}
                </span>
              )}
            </Button>
          </Link>
        </>
      }
    >
      {error && (
        <div className="mb-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatsCard
          label="Net Revenue"
          value={formatCurrency(revenue.netRevenue)}
          subtext={
            Number(revenue.pendingRefunds || 0) > 0
              ? `${formatCurrency(revenue.totalRevenue)} collected · ${formatCurrency(revenue.pendingRefunds)} pending refund`
              : `${formatCurrency(revenue.totalRevenue)} collected · ${formatCurrency(revenue.totalRefunded)} refunded`
          }
          icon="💰"
          accent="emerald"
        />
        <StatsCard
          label="Total Bookings"
          value={bookings.totalBookings ?? 0}
          subtext={`${bookings.confirmed ?? 0} confirmed · ${bookings.completed ?? 0} completed`}
          icon="📅"
          accent="sky"
        />
        <StatsCard
          label="Pending Approvals"
          value={facilities.pending ?? 0}
          subtext={`${facilities.approved ?? 0} approved of ${facilities.totalFacilities ?? 0} venues`}
          icon="⏳"
          accent={facilities.pending > 0 ? 'amber' : 'emerald'}
        />
        <StatsCard
          label="Registered Users"
          value={users.totalUsers ?? 0}
          subtext={`${users.players ?? 0} players · ${users.owners ?? 0} owners`}
          icon="👥"
          accent="violet"
        />
      </div>

      {/* Charts Row */}
      <div className="mt-6 grid gap-5 xl:grid-cols-12">
        <div className="surface-card p-6 xl:col-span-7">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-900">6-Month Activity</h2>
              <p className="text-xs text-slate-500">Bookings volume and confirmed revenue trend</p>
            </div>
            <div className="flex rounded-xl border border-slate-200 bg-slate-50 p-1">
              {[
                ['bookings', 'Bookings'],
                ['revenue', 'Revenue'],
              ].map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setChartMetric(key)}
                  className={`cursor-pointer rounded-lg px-3 py-1 text-xs font-semibold transition ${
                    chartMetric === key
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
          <MonthlyBarChart data={analytics?.monthlySeries || []} metric={chartMetric} />
        </div>

        <div className="surface-card p-6 xl:col-span-5">
          <h2 className="text-base font-bold text-slate-900">Facility Status Mix</h2>
          <p className="mb-5 text-xs text-slate-500">Distribution across approval workflow</p>
          <StatusDonutChart
            centerLabel="Venues"
            segments={[
              { label: 'Approved', value: facilities.approved ?? 0, color: '#18422f' },
              { label: 'Pending', value: facilities.pending ?? 0, color: '#c2821e' },
              { label: 'Rejected', value: facilities.rejected ?? 0, color: '#b83d3d' },
              { label: 'Draft', value: facilities.draft ?? 0, color: '#9aa59f' },
              { label: 'Inactive', value: facilities.inactive ?? 0, color: '#5c6862' },
            ]}
          />
        </div>
      </div>

      {/* Bottom Row */}
      <div className="mt-6 grid gap-5 xl:grid-cols-12">
        {/* Pending Queue */}
        <div className="surface-card p-6 xl:col-span-5">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900">Pending Approvals</h2>
              <p className="text-xs text-slate-500">Venues awaiting admin review</p>
            </div>
            <Link to="/admin/approvals" className="text-xs font-semibold text-brand-600 hover:text-brand-700">
              View all →
            </Link>
          </div>
          {pendingFacilities.length === 0 ? (
            <div className="rounded-xl bg-emerald-50/70 p-6 text-center text-sm text-emerald-800">
              All caught up! No pending facilities in the queue.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {pendingFacilities.map((f) => (
                <div key={f.facilityId} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-900">{f.facilityName}</p>
                    <p className="text-xs text-slate-500">
                      {f.city}, {f.state} · {(f.sports || []).map((s) => s.sportName).join(', ')}
                    </p>
                  </div>
                  <Link
                    to="/admin/approvals"
                    className="shrink-0 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Review
                  </Link>
                </div>
              ))}
            </div>
          )}

          <div className="mt-6 border-t border-slate-100 pt-5">
            <h3 className="mb-3 text-sm font-bold text-slate-900">Popular Sports</h3>
            <HorizontalBarList
              items={(analytics?.bookingsBySport || []).slice(0, 5).map((s) => ({
                label: s.sportName,
                value: s.bookings,
                meta: `${s.bookings} bookings · ${s.facilities} venues`,
              }))}
              emptyLabel="No sport metrics yet."
            />
          </div>
        </div>

        {/* Recent Bookings */}
        <div className="surface-card overflow-hidden xl:col-span-7">
          <div className="flex items-center justify-between px-6 py-5 border-b border-slate-100">
            <div>
              <h2 className="text-base font-bold text-slate-900">Recent Bookings</h2>
              <p className="text-xs text-slate-500">Latest court reservations across the platform</p>
            </div>
            <Link to="/admin/bookings" className="text-xs font-semibold text-brand-600 hover:text-brand-700">
              Manage all →
            </Link>
          </div>
          {recentBookings.length === 0 ? (
            <p className="p-8 text-center text-sm text-slate-400">No bookings recorded yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[600px] text-left text-xs">
                <thead className="bg-slate-50 text-slate-500 uppercase tracking-wide">
                  <tr>
                    <th className="px-6 py-3">Reference</th>
                    <th className="px-4 py-3">Player</th>
                    <th className="px-4 py-3">Venue / Court</th>
                    <th className="px-4 py-3">Amount</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-6 py-3">Payment</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {recentBookings.map((b) => (
                    <tr key={b.bookingId} className="hover:bg-slate-50/60">
                      <td className="px-6 py-3.5">
                        <p className="font-mono font-semibold text-slate-800">{b.bookingReference}</p>
                        <p className="text-[11px] text-slate-400">{formatDate(b.createdAt)}</p>
                      </td>
                      <td className="px-4 py-3.5 font-medium text-slate-700">{b.userName || `User #${b.userId}`}</td>
                      <td className="px-4 py-3.5">
                        <p className="font-medium text-slate-800">{b.facilityName}</p>
                        <p className="text-[11px] text-slate-400">{b.courtName}</p>
                      </td>
                      <td className="px-4 py-3.5 font-semibold text-slate-900 tabular-nums">
                        {formatCurrency(b.finalAmount)}
                      </td>
                      <td className="px-4 py-3.5">
                        <Badge tone={BOOKING_STATUS_TONE[b.bookingStatus] || 'gray'} dot>
                          {b.bookingStatus}
                        </Badge>
                      </td>
                      <td className="px-6 py-3.5">
                        <Badge tone={PAYMENT_STATUS_TONE[b.paymentStatus] || 'gray'}>
                          {b.paymentStatus}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </PageShell>
  );
}
