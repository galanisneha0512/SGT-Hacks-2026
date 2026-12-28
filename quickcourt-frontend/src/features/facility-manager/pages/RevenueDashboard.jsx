import { useCallback, useEffect, useState } from 'react';
import PageShell from '../../../components/common/PageShell.jsx';
import Loader from '../../../components/common/Loader.jsx';
import StatsCard from '../../admin/components/StatsCard.jsx';
import { HorizontalBarList } from '../../admin/components/AnalyticsChart.jsx';
import { managerService } from '../managerService.js';
import { formatCurrency } from '../../../utils/formatCurrency.js';

export default function RevenueDashboard() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await managerService.bookings({ page: 0, size: 50 });
      setBookings(res?.items || []);
    } catch (err) {
      setError(err.message || 'Failed to load revenue data');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) return <Loader label="Calculating revenue..." />;

  const earned = bookings.filter(
    (b) => b.bookingStatus === 'CONFIRMED' || b.bookingStatus === 'COMPLETED'
  );
  const cancelled = bookings.filter((b) => b.bookingStatus === 'CANCELLED');
  const totalRevenue = earned.reduce((sum, b) => sum + (Number(b.finalAmount) || 0), 0);
  const lostRevenue = cancelled.reduce((sum, b) => sum + (Number(b.finalAmount) || 0), 0);

  const byFacility = {};
  earned.forEach((b) => {
    const key = b.facilityName || `Facility #${b.facilityId}`;
    byFacility[key] = (byFacility[key] || 0) + (Number(b.finalAmount) || 0);
  });

  const barItems = Object.entries(byFacility)
    .sort((a, b) => b[1] - a[1])
    .map(([label, value]) => ({
      label,
      value,
      meta: formatCurrency(value),
    }));

  return (
    <PageShell
      wide
      eyebrow="Earnings"
      title="Revenue Dashboard"
      subtitle="Summary based on your latest 50 venue bookings."
    >
      {error && (
        <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-3">
        <StatsCard
          label="Confirmed Revenue"
          value={formatCurrency(totalRevenue)}
          subtext={`${earned.length} confirmed/completed bookings`}
          icon="💰"
          accent="emerald"
        />
        <StatsCard
          label="Average Booking"
          value={earned.length > 0 ? formatCurrency(totalRevenue / earned.length) : '₹0'}
          subtext="Per confirmed slot"
          icon="📊"
          accent="sky"
        />
        <StatsCard
          label="Cancelled Value"
          value={formatCurrency(lostRevenue)}
          subtext={`${cancelled.length} cancelled bookings`}
          icon="↩️"
          accent="rose"
        />
      </div>

      <div className="surface-card mt-6 p-6">
        <h2 className="text-base font-bold text-slate-900">Revenue by Facility</h2>
        <p className="mb-5 text-xs text-slate-500">Contribution from confirmed and completed reservations</p>
        <HorizontalBarList items={barItems} emptyLabel="No confirmed revenue yet." />
      </div>
    </PageShell>
  );
}
