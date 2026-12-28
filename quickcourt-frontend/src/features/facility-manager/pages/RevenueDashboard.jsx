import { useCallback, useEffect, useState } from 'react';
import PageShell from '../../../components/common/PageShell.jsx';
import Loader from '../../../components/common/Loader.jsx';
import Button from '../../../components/common/Button.jsx';
import StatsCard from '../../admin/components/StatsCard.jsx';
import {
  AreaTrendChart,
  MonthlyBarChart,
  PeakHoursBarChart,
  PieShareChart,
  StatusDonutChart,
} from '../../admin/components/AnalyticsChart.jsx';
import { managerService } from '../managerService.js';
import { formatCurrency } from '../../../utils/formatCurrency.js';

function formatHourFull(hour) {
  const h = Number(hour) % 24;
  const suffix = h >= 12 ? 'PM' : 'AM';
  const display = h % 12 === 0 ? 12 : h % 12;
  return `${display}:00 ${suffix}`;
}

const FACILITY_COLORS = ['#18422f', '#3e7358', '#6da185', '#c2821e', '#285374', '#8b5cf6'];

const SAMPLE_OWNER_ANALYTICS = {
  facilities: { totalFacilities: 3, approved: 3, pending: 0, rejected: 0, draft: 0, inactive: 0 },
  bookings: { totalBookings: 68, confirmed: 19, pending: 5, completed: 37, cancelled: 5, expired: 2 },
  revenue: {
    totalRevenue: 64200,
    totalRefunded: 3600,
    pendingRefunds: 1150,
    netRevenue: 60600,
    successfulPayments: 59,
    failedPayments: 4,
  },
  monthlySeries: [
    { month: '2026-07', bookings: 7, revenue: 6400 },
    { month: '2026-08', bookings: 10, revenue: 9100 },
    { month: '2026-09', bookings: 12, revenue: 11400 },
    { month: '2026-10', bookings: 11, revenue: 10200 },
    { month: '2026-11', bookings: 13, revenue: 12600 },
    { month: '2026-12', bookings: 15, revenue: 14500 },
  ],
  peakHours: [
    { hour: 6, bookings: 4 },
    { hour: 7, bookings: 7 },
    { hour: 8, bookings: 6 },
    { hour: 17, bookings: 9 },
    { hour: 18, bookings: 12 },
    { hour: 19, bookings: 16 },
    { hour: 20, bookings: 11 },
    { hour: 21, bookings: 3 },
  ],
  topFacilities: [
    { facilityId: 1, facilityName: 'The Green Court Bandra', city: 'Mumbai', bookings: 30, revenue: 28400 },
    { facilityId: 2, facilityName: 'Kickoff Turf Lower Parel', city: 'Mumbai', bookings: 24, revenue: 24900 },
    { facilityId: 3, facilityName: 'SmashPoint Arena Thane', city: 'Thane', bookings: 14, revenue: 10900 },
  ],
};

function exportRevenueCsv(analytics) {
  const rows = [
    ['Section', 'Label', 'Bookings', 'Revenue (INR)'],
    ...(analytics?.monthlySeries || []).map((m) => ['Monthly', m.month, m.bookings, m.revenue]),
    ...(analytics?.topFacilities || []).map((f) => ['Facility', f.facilityName, f.bookings, f.revenue]),
    ...(analytics?.peakHours || []).map((p) => ['Peak Hour', formatHourFull(p.hour), p.bookings, '']),
  ];
  const csv = rows.map((r) => r.map((cell) => `"${String(cell ?? '').replace(/"/g, '""')}"`).join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `quickcourt-owner-revenue-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export default function RevenueDashboard() {
  const [analytics, setAnalytics] = useState(null);
  const [bookings, setBookings] = useState([]);
  const [trendMetric, setTrendMetric] = useState('revenue');
  const [chartStyle, setChartStyle] = useState('area');
  const [previewMode, setPreviewMode] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    setPreviewMode(false);
    try {
      const ownerAnalytics = await managerService.analytics();
      setAnalytics(ownerAnalytics);
      setBookings([]);
    } catch (err) {
      if (err.isNetworkError || err.status === 0) {
        setAnalytics(SAMPLE_OWNER_ANALYTICS);
        setPreviewMode(true);
      } else if (err.status === 404 || err.status === 405) {
        try {
          const res = await managerService.bookings({ page: 0, size: 50 });
          setBookings(res?.items || []);
        } catch (fallbackErr) {
          setError(fallbackErr.message || 'Failed to load revenue data');
        }
      } else {
        setError(err.message || 'Failed to load revenue data');
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) return <Loader label="Building revenue dashboard..." />;

  const rev = analytics?.revenue;
  const bookStats = analytics?.bookings;
  const facStats = analytics?.facilities;

  const earned = bookings.filter(
    (b) => b.bookingStatus === 'CONFIRMED' || b.bookingStatus === 'COMPLETED'
  );
  const cancelled = bookings.filter((b) => b.bookingStatus === 'CANCELLED');

  const netRevenue = rev
    ? Number(rev.netRevenue || 0)
    : earned.reduce((sum, b) => sum + (Number(b.finalAmount) || 0), 0);
  const grossRevenue = rev ? Number(rev.totalRevenue || 0) : netRevenue;
  const refunded = rev
    ? Number(rev.totalRefunded || 0)
    : cancelled.reduce((sum, b) => sum + (Number(b.finalAmount) || 0), 0);
  const pendingRefunds = rev ? Number(rev.pendingRefunds || 0) : 0;
  const successfulPayments = Number(rev?.successfulPayments ?? earned.length);
  const failedPayments = Number(rev?.failedPayments ?? 0);
  const totalPaymentAttempts = successfulPayments + failedPayments;
  const paymentSuccessRate =
    totalPaymentAttempts > 0 ? Math.round((successfulPayments / totalPaymentAttempts) * 100) : 100;

  const confirmedCount = bookStats
    ? (bookStats.confirmed || 0) + (bookStats.completed || 0)
    : earned.length;
  const avgBookingValue = confirmedCount > 0 ? grossRevenue / confirmedCount : 0;
  const netRetentionPct = grossRevenue > 0 ? Math.min(100, Math.round((netRevenue / grossRevenue) * 100)) : 100;

  const monthlySeries = analytics?.monthlySeries || [];
  const lastMonth = monthlySeries[monthlySeries.length - 1];
  const prevMonth = monthlySeries[monthlySeries.length - 2];
  const momDelta =
    prevMonth && Number(prevMonth.revenue) > 0
      ? Math.round(((Number(lastMonth?.revenue || 0) - Number(prevMonth.revenue)) / Number(prevMonth.revenue)) * 100)
      : null;

  const topFacilities = analytics?.topFacilities
    ? analytics.topFacilities
    : (() => {
        const map = {};
        earned.forEach((b) => {
          const key = b.facilityName || `Facility #${b.facilityId}`;
          if (!map[key]) map[key] = { facilityId: key, facilityName: key, city: '—', bookings: 0, revenue: 0 };
          map[key].bookings += 1;
          map[key].revenue += Number(b.finalAmount) || 0;
        });
        return Object.values(map).sort((a, b) => b.revenue - a.revenue);
      })();

  const totalFacilityRevenue = topFacilities.reduce((sum, f) => sum + Number(f.revenue || 0), 0);

  const facilityPieSegments = topFacilities.map((f, idx) => ({
    label: f.facilityName,
    value: Number(f.revenue || 0),
    color: FACILITY_COLORS[idx % FACILITY_COLORS.length],
  }));

  const cashflowPieSegments = [
    { label: 'Net Kept', value: Math.max(netRevenue, 0), color: '#18422f' },
    { label: 'Refunded', value: Math.max(refunded, 0), color: '#b83d3d' },
    { label: 'Pending Refunds', value: Math.max(pendingRefunds, 0), color: '#c2821e' },
  ];

  const bookingStatusSegments = [
    { label: 'Completed', value: bookStats?.completed ?? 0, color: '#18422f' },
    { label: 'Confirmed', value: bookStats?.confirmed ?? earned.length, color: '#3e7358' },
    { label: 'Pending', value: bookStats?.pending ?? 0, color: '#c2821e' },
    { label: 'Cancelled', value: bookStats?.cancelled ?? cancelled.length, color: '#b83d3d' },
    { label: 'Expired', value: bookStats?.expired ?? 0, color: '#9aa59f' },
  ];

  const peakHours = analytics?.peakHours || [];
  const busiestHour =
    peakHours.length > 0
      ? peakHours.reduce((best, cur) => (Number(cur.bookings) > Number(best.bookings) ? cur : best), peakHours[0])
      : null;

  return (
    <PageShell
      wide
      eyebrow="Owner Earnings & Insights"
      title="Revenue Dashboard"
      subtitle="Track net income, venue revenue share, booking mix, cashflow health, and peak hours."
      actions={
        <>
          <Button variant="secondary" onClick={() => exportRevenueCsv(analytics || {})}>
            ↓ Export CSV
          </Button>
          <Button onClick={load}>↻ Refresh</Button>
        </>
      }
    >
      {previewMode && (
        <div className="mb-5 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#c7dbd0] bg-[#eaf3ed] px-4 py-3 text-xs font-medium text-[#18422f]">
          <span>
            Showing sample preview data because the backend server is offline. Start Spring Boot on port 8080 to see live earnings.
          </span>
          <span className="rounded-full bg-white px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#18422f]">
            Preview Mode
          </span>
        </div>
      )}

      {error && (
        <div className="mb-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {/* Hero Net Revenue Summary Banner */}
      <section className="mb-6 overflow-hidden rounded-[22px] bg-[#18422f] p-6 text-white shadow-lg shadow-[#18422f]/10 sm:p-7">
        <div className="grid gap-6 lg:grid-cols-12 lg:items-center">
          <div className="space-y-2 lg:col-span-7">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-white/15 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.1em] text-[#dceade]">
                Net Revenue
              </span>
              {momDelta !== null && (
                <span
                  className={`rounded-full px-2.5 py-1 text-[11px] font-bold tabular-nums ${
                    momDelta >= 0 ? 'bg-[#d9e7d6] text-[#143625]' : 'bg-rose-100 text-rose-800'
                  }`}
                >
                  {momDelta >= 0 ? '↑' : '↓'} {Math.abs(momDelta)}% vs last month
                </span>
              )}
            </div>
            <p className="text-3xl font-extrabold tracking-tight tabular-nums sm:text-4xl lg:text-[2.6rem]">
              {formatCurrency(netRevenue)}
            </p>
            <p className="max-w-xl text-xs leading-relaxed text-[#d7e5dc] sm:text-sm">
              Collected {formatCurrency(grossRevenue)} across {confirmedCount} confirmed &amp; completed bookings
              {facStats ? ` at ${facStats.approved ?? facStats.totalFacilities} active venues` : ''}.
              {busiestHour ? ` Peak slot: ${formatHourFull(busiestHour.hour)} (${busiestHour.bookings} bookings).` : ''}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-xs lg:col-span-5">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#cfe2d6]">Retention Rate</p>
              <p className="mt-1 text-xl font-extrabold tabular-nums">{netRetentionPct}%</p>
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/20">
                <div className="h-full rounded-full bg-[#d9e7d6]" style={{ width: `${netRetentionPct}%` }} />
              </div>
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#cfe2d6]">Payment Success</p>
              <p className="mt-1 text-xl font-extrabold tabular-nums">{paymentSuccessRate}%</p>
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/20">
                <div className="h-full rounded-full bg-[#9ad9b2]" style={{ width: `${paymentSuccessRate}%` }} />
              </div>
            </div>
            <div className="col-span-2 flex flex-wrap items-center justify-between gap-2 border-t border-white/15 pt-2.5 text-[11px] text-[#d7e5dc]">
              <span>{successfulPayments} paid transactions</span>
              <span>{failedPayments} failed attempts</span>
            </div>
          </div>
        </div>
      </section>

      {/* KPI Row */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatsCard
          label="Gross Collected"
          value={formatCurrency(grossRevenue)}
          subtext={`${successfulPayments} successful payments`}
          icon="💳"
          accent="emerald"
        />
        <StatsCard
          label="Average Booking"
          value={formatCurrency(avgBookingValue)}
          subtext={`${confirmedCount} confirmed / completed`}
          icon="📊"
          accent="sky"
        />
        <StatsCard
          label="Settled Refunds"
          value={formatCurrency(refunded)}
          subtext={bookStats ? `${bookStats.cancelled || 0} cancelled bookings` : `${cancelled.length} cancelled`}
          icon="↩️"
          accent="rose"
        />
        <StatsCard
          label="Pending Refunds"
          value={formatCurrency(pendingRefunds)}
          subtext="Initiated (24–48 hr window)"
          icon="⏳"
          accent={pendingRefunds > 0 ? 'amber' : 'emerald'}
        />
      </div>

      {/* Primary Charts: Trend + Booking Status Donut */}
      <div className="mt-6 grid gap-5 xl:grid-cols-12">
        <div className="surface-card min-w-0 p-5 sm:p-6 xl:col-span-8">
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-base font-extrabold text-[#111814]">6-Month Performance Trend</h2>
              <p className="text-xs text-[#66716b]">Hover any point or bar to inspect monthly earnings &amp; volume</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex rounded-xl border border-[#e4e9e6] bg-[#f7faf8] p-1">
                {[
                  ['revenue', 'Revenue'],
                  ['bookings', 'Bookings'],
                ].map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setTrendMetric(key)}
                    className={`cursor-pointer rounded-lg px-3 py-1 text-xs font-bold transition ${
                      trendMetric === key
                        ? 'bg-[#18422f] text-white shadow-xs'
                        : 'text-[#5c6862] hover:text-[#111814]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <div className="inline-flex rounded-xl border border-[#e4e9e6] bg-[#f7faf8] p-1">
                {[
                  ['area', 'Area'],
                  ['bar', 'Bar'],
                ].map(([style, label]) => (
                  <button
                    key={style}
                    type="button"
                    onClick={() => setChartStyle(style)}
                    className={`cursor-pointer rounded-lg px-2.5 py-1 text-xs font-bold transition ${
                      chartStyle === style
                        ? 'bg-white text-[#111814] shadow-xs'
                        : 'text-[#66716b] hover:text-[#111814]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {chartStyle === 'area' ? (
            <AreaTrendChart data={monthlySeries} metric={trendMetric} />
          ) : (
            <MonthlyBarChart data={monthlySeries} metric={trendMetric} />
          )}
        </div>

        <div className="surface-card min-w-0 p-5 sm:p-6 xl:col-span-4">
          <h2 className="text-base font-extrabold text-[#111814]">Booking Status Mix</h2>
          <p className="mb-5 text-xs text-[#66716b]">Lifecycle breakdown across all reservations</p>
          <StatusDonutChart centerLabel="Bookings" segments={bookingStatusSegments} />
        </div>
      </div>

      {/* Pie Charts Row: Facility Share + Cashflow Mix */}
      <div className="mt-6 grid gap-5 xl:grid-cols-2">
        <div className="surface-card min-w-0 p-5 sm:p-6">
          <div className="mb-4">
            <h2 className="text-base font-extrabold text-[#111814]">Revenue Share by Facility</h2>
            <p className="text-xs text-[#66716b]">Tap or hover a slice to compare contribution across venues</p>
          </div>
          <PieShareChart
            segments={facilityPieSegments}
            centerLabel="Revenue"
            valueFormatter={(v) => formatCurrency(v)}
            emptyLabel="No venue revenue recorded yet."
          />
        </div>

        <div className="surface-card min-w-0 p-5 sm:p-6">
          <div className="mb-4">
            <h2 className="text-base font-extrabold text-[#111814]">Cashflow &amp; Refund Breakdown</h2>
            <p className="text-xs text-[#66716b]">Proportion of gross payments retained vs refunded</p>
          </div>
          <PieShareChart
            segments={cashflowPieSegments}
            centerLabel="Gross"
            valueFormatter={(v) => formatCurrency(v)}
            emptyLabel="No payment cashflow recorded yet."
          />
        </div>
      </div>

      {/* Peak Hours Histogram + Top Facilities Table */}
      <div className="mt-6 grid gap-5 xl:grid-cols-12">
        <div className="surface-card min-w-0 p-5 sm:p-6 xl:col-span-6">
          <div className="mb-2 flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 className="text-base font-extrabold text-[#111814]">Peak Booking Hours</h2>
              <p className="text-xs text-[#66716b]">Demand distribution by court start hour</p>
            </div>
            {busiestHour && (
              <span className="rounded-full bg-[#eaf3ed] px-3 py-1 text-[11px] font-bold text-[#18422f]">
                Busiest: {formatHourFull(busiestHour.hour)}
              </span>
            )}
          </div>
          <PeakHoursBarChart data={peakHours} />
        </div>

        <div className="surface-card min-w-0 overflow-hidden xl:col-span-6">
          <div className="border-b border-[#e8ece9] px-5 py-4 sm:px-6">
            <h2 className="text-base font-extrabold text-[#111814]">Venue Performance Table</h2>
            <p className="text-xs text-[#66716b]">Ranked by revenue with share and average ticket value</p>
          </div>
          {topFacilities.length === 0 ? (
            <p className="p-8 text-center text-sm text-[#7c8781]">No facility revenue recorded yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[460px] text-left text-xs sm:text-sm">
                <thead className="bg-[#f7faf8] text-[11px] font-bold uppercase tracking-wide text-[#66716b]">
                  <tr>
                    <th className="px-5 py-3">Venue</th>
                    <th className="px-3 py-3 text-right">Bookings</th>
                    <th className="px-3 py-3 text-right">Avg Ticket</th>
                    <th className="px-3 py-3 text-right">Share</th>
                    <th className="px-5 py-3 text-right">Revenue</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#eef2ef]">
                  {topFacilities.map((f, idx) => {
                    const revVal = Number(f.revenue || 0);
                    const bCount = Number(f.bookings || 0);
                    const avgTicket = bCount > 0 ? revVal / bCount : 0;
                    const sharePct = totalFacilityRevenue > 0 ? Math.round((revVal / totalFacilityRevenue) * 100) : 0;
                    return (
                      <tr key={f.facilityId || f.facilityName} className="hover:bg-[#f9fbfa]">
                        <td className="px-5 py-3.5">
                          <div className="flex items-center gap-2.5">
                            <span
                              className="h-2.5 w-2.5 shrink-0 rounded-full"
                              style={{ backgroundColor: FACILITY_COLORS[idx % FACILITY_COLORS.length] }}
                            />
                            <div className="min-w-0">
                              <p className="truncate font-bold text-[#111814]">{f.facilityName}</p>
                              <p className="text-[11px] text-[#66716b]">{f.city}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-3 py-3.5 text-right font-semibold text-[#2c3631] tabular-nums">
                          {bCount}
                        </td>
                        <td className="px-3 py-3.5 text-right text-[#5c6862] tabular-nums">
                          {formatCurrency(avgTicket)}
                        </td>
                        <td className="px-3 py-3.5 text-right tabular-nums">
                          <span className="rounded-full bg-[#eaf3ed] px-2 py-0.5 text-[11px] font-bold text-[#18422f]">
                            {sharePct}%
                          </span>
                        </td>
                        <td className="px-5 py-3.5 text-right font-extrabold text-[#18422f] tabular-nums">
                          {formatCurrency(revVal)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </PageShell>
  );
}
