import { useCallback, useEffect, useState } from 'react';
import PageShell from '../../../components/common/PageShell.jsx';
import Button from '../../../components/common/Button.jsx';
import Loader from '../../../components/common/Loader.jsx';
import StatsCard from '../components/StatsCard.jsx';
import {
  MonthlyBarChart,
  StatusDonutChart,
  HorizontalBarList,
} from '../components/AnalyticsChart.jsx';
import { adminService } from '../adminService.js';
import { formatCurrency } from '../../../utils/formatCurrency.js';

function formatHourLabel(hour) {
  const h = Number(hour) % 24;
  const suffix = h >= 12 ? 'PM' : 'AM';
  const display = h % 12 === 0 ? 12 : h % 12;
  return `${display}:00 ${suffix}`;
}

export default function Analytics() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await adminService.analytics();
      setData(res);
    } catch (err) {
      setError(err.message || 'Failed to load analytics');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) return <Loader label="Computing analytics..." />;

  const users = data?.users || {};
  const facilities = data?.facilities || {};
  const bookings = data?.bookings || {};
  const revenue = data?.revenue || {};

  return (
    <PageShell
      wide
      eyebrow="Insights"
      title="Platform Analytics"
      subtitle="Live utilization, revenue, sport popularity, and top-performing venues."
      actions={
        <Button variant="secondary" onClick={load}>
          ↻ Refresh
        </Button>
      }
    >
      {error && (
        <div className="mb-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatsCard
          label="Active Users"
          value={users.activeUsers ?? 0}
          subtext={`of ${users.totalUsers ?? 0} registered accounts`}
          icon="👥"
          accent="violet"
        />
        <StatsCard
          label="Approved Venues"
          value={facilities.approved ?? 0}
          subtext={`${facilities.pending ?? 0} awaiting review`}
          icon="🏟️"
          accent="emerald"
        />
        <StatsCard
          label="Confirmed Bookings"
          value={(bookings.confirmed ?? 0) + (bookings.completed ?? 0)}
          subtext={`${bookings.cancelled ?? 0} cancelled · ${bookings.pending ?? 0} pending`}
          icon="✅"
          accent="sky"
        />
        <StatsCard
          label="Net Revenue"
          value={formatCurrency(revenue.netRevenue)}
          subtext={
            Number(revenue.pendingRefunds || 0) > 0
              ? `${formatCurrency(revenue.pendingRefunds)} pending refund · Avg: ${
                  bookings.totalBookings > 0
                    ? formatCurrency((Number(revenue.netRevenue) || 0) / bookings.totalBookings)
                    : '₹0'
                }`
              : `Avg/booking: ${
                  bookings.totalBookings > 0
                    ? formatCurrency((Number(revenue.netRevenue) || 0) / bookings.totalBookings)
                    : '₹0'
                }`
          }
          icon="📈"
          accent="amber"
        />
      </div>

      <div className="mt-6 grid gap-5 xl:grid-cols-2">
        <div className="surface-card p-6">
          <h2 className="text-base font-bold text-slate-900">Monthly Bookings</h2>
          <p className="mb-4 text-xs text-slate-500">Reservation count over the last 6 months</p>
          <MonthlyBarChart data={data?.monthlySeries || []} metric="bookings" />
        </div>
        <div className="surface-card p-6">
          <h2 className="text-base font-bold text-slate-900">Monthly Revenue</h2>
          <p className="mb-4 text-xs text-slate-500">Confirmed and completed booking value</p>
          <MonthlyBarChart data={data?.monthlySeries || []} metric="revenue" />
        </div>
      </div>

      <div className="mt-6 grid gap-5 xl:grid-cols-12">
        <div className="surface-card p-6 xl:col-span-5">
          <h2 className="text-base font-bold text-slate-900">Booking Status Breakdown</h2>
          <p className="mb-5 text-xs text-slate-500">All-time booking lifecycle mix</p>
          <StatusDonutChart
            centerLabel="Bookings"
            segments={[
              { label: 'Confirmed', value: bookings.confirmed ?? 0, color: '#18422f' },
              { label: 'Completed', value: bookings.completed ?? 0, color: '#3e7358' },
              { label: 'Pending', value: bookings.pending ?? 0, color: '#c2821e' },
              { label: 'Cancelled', value: bookings.cancelled ?? 0, color: '#b83d3d' },
              { label: 'Expired', value: bookings.expired ?? 0, color: '#9aa59f' },
            ]}
          />
        </div>

        <div className="surface-card p-6 xl:col-span-7">
          <h2 className="text-base font-bold text-slate-900">Bookings by Sport</h2>
          <p className="mb-4 text-xs text-slate-500">Demand and venue supply across active sports</p>
          <HorizontalBarList
            items={(data?.bookingsBySport || []).map((s) => ({
              label: s.sportName,
              value: s.bookings,
              meta: `${s.bookings} bookings · ${s.facilities} venues`,
            }))}
            emptyLabel="No sport activity recorded yet."
          />
        </div>
      </div>

      <div className="mt-6 grid gap-5 xl:grid-cols-12">
        <div className="surface-card p-6 xl:col-span-6">
          <h2 className="text-base font-bold text-slate-900">Peak Booking Hours</h2>
          <p className="mb-4 text-xs text-slate-500">Most requested court start times across the platform</p>
          <HorizontalBarList
            items={(data?.peakHours || []).map((p) => ({
              label: formatHourLabel(p.hour),
              value: Number(p.bookings || 0),
              meta: `${p.bookings} bookings`,
            }))}
            emptyLabel="No peak hour activity recorded yet."
          />
        </div>

        <div className="surface-card overflow-hidden xl:col-span-6">
          <div className="border-b border-slate-100 px-6 py-5">
            <h2 className="text-base font-bold text-slate-900">Top Performing Facilities</h2>
            <p className="text-xs text-slate-500">Top 5 approved venues ranked by booking volume and revenue</p>
          </div>
          {(data?.topFacilities || []).length === 0 ? (
            <p className="p-8 text-center text-sm text-slate-400">No approved facilities with activity yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[480px] text-left text-sm">
                <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-6 py-3.5">Rank</th>
                    <th className="px-4 py-3.5">Facility</th>
                    <th className="px-4 py-3.5">City</th>
                    <th className="px-4 py-3.5 text-right">Bookings</th>
                    <th className="px-6 py-3.5 text-right">Revenue</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {(data?.topFacilities || []).map((f, idx) => (
                    <tr key={f.facilityId} className="hover:bg-slate-50/70">
                      <td className="px-6 py-3.5 font-bold text-slate-400 tabular-nums">#{idx + 1}</td>
                      <td className="px-4 py-3.5 font-semibold text-slate-900">{f.facilityName}</td>
                      <td className="px-4 py-3.5 text-xs text-slate-500">{f.city}</td>
                      <td className="px-4 py-3.5 text-right font-semibold text-slate-800 tabular-nums">
                        {f.bookings}
                      </td>
                      <td className="px-6 py-3.5 text-right font-bold text-brand-700 tabular-nums">
                        {formatCurrency(f.revenue)}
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
