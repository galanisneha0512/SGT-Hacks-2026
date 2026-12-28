import { useCallback, useEffect, useState } from 'react';
import PageShell from '../../../components/common/PageShell.jsx';
import Badge from '../../../components/common/Badge.jsx';
import Button from '../../../components/common/Button.jsx';
import Loader from '../../../components/common/Loader.jsx';
import Pagination from '../../../components/common/Pagination.jsx';
import EmptyState from '../../../components/common/EmptyState.jsx';
import StatsCard from '../components/StatsCard.jsx';
import { adminService } from '../adminService.js';
import { PAYMENT_STATUS_TONE } from '../../../utils/constants.js';
import { formatCurrency } from '../../../utils/formatCurrency.js';
import { formatDate, formatTime } from '../../../utils/formatDate.js';

export default function ManagePayments() {
  const [status, setStatus] = useState('');
  const [method, setMethod] = useState('');
  const [page, setPage] = useState(0);
  const [data, setData] = useState({ items: [], totalPages: 0, totalItems: 0 });
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [paymentsRes, analyticsRes] = await Promise.all([
        adminService.payments({ status, method, page, size: 12 }),
        adminService.analytics(),
      ]);
      setData(paymentsRes || { items: [], totalPages: 0, totalItems: 0 });
      setSummary(analyticsRes?.revenue || null);
    } catch (err) {
      setError(err.message || 'Failed to load payments');
    } finally {
      setLoading(false);
    }
  }, [status, method, page]);

  useEffect(() => {
    load();
  }, [load]);

  const totalAttempts = (summary?.successfulPayments || 0) + (summary?.failedPayments || 0);
  const successRate =
    totalAttempts > 0 ? `${Math.round(((summary?.successfulPayments || 0) / totalAttempts) * 100)}%` : '—';

  return (
    <PageShell
      wide
      eyebrow="Finance & Ledger"
      title="Manage Payments"
      subtitle="Track every payment, refund, transaction reference, and provider."
      actions={
        <Button variant="secondary" onClick={load}>
          ↻ Refresh
        </Button>
      }
    >
      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatsCard
          label="Gross Collected"
          value={formatCurrency(summary?.totalRevenue)}
          subtext={`${summary?.successfulPayments ?? 0} successful transactions`}
          icon="💳"
          accent="emerald"
        />
        <StatsCard
          label="Total Refunded"
          value={formatCurrency(summary?.totalRefunded)}
          subtext={
            Number(summary?.pendingRefunds || 0) > 0
              ? `${formatCurrency(summary.pendingRefunds)} pending settlement`
              : 'Returned to players'
          }
          icon="↩️"
          accent="sky"
        />
        <StatsCard
          label="Net Revenue"
          value={formatCurrency(summary?.netRevenue)}
          subtext="After refunds"
          icon="💰"
          accent="violet"
        />
        <StatsCard
          label="Success Rate"
          value={successRate}
          subtext={`${summary?.failedPayments ?? 0} failed attempts`}
          icon="📊"
          accent={summary?.failedPayments > 0 ? 'amber' : 'emerald'}
        />
      </div>

      <div className="surface-card mb-5 flex flex-wrap items-center justify-between gap-3 p-4">
        <div className="flex flex-wrap items-center gap-3">
          <select
            value={status}
            onChange={(e) => {
              setPage(0);
              setStatus(e.target.value);
            }}
            className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm outline-none focus:border-brand-500"
          >
            <option value="">All statuses</option>
            <option value="SUCCESS">Success</option>
            <option value="INITIATED">Initiated</option>
            <option value="FAILED">Failed</option>
            <option value="REFUNDED">Refunded</option>
          </select>
          <select
            value={method}
            onChange={(e) => {
              setPage(0);
              setMethod(e.target.value);
            }}
            className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm outline-none focus:border-brand-500"
          >
            <option value="">All methods</option>
            <option value="UPI">UPI</option>
            <option value="CARD">Card</option>
            <option value="CASH">Cash</option>
            <option value="OTHER">Other</option>
          </select>
        </div>
        <span className="text-xs font-medium text-slate-500 tabular-nums">
          {data.totalItems ?? 0} records
        </span>
      </div>

      {error && (
        <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {loading ? (
        <Loader label="Loading payments..." />
      ) : data.items.length === 0 ? (
        <EmptyState
          icon="💳"
          title="No payment transactions found"
          description="Transactions will appear here once players pay for court bookings."
        />
      ) : (
        <>
          <div className="surface-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[880px] text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-5 py-3.5">Transaction</th>
                    <th className="px-4 py-3.5">Booking</th>
                    <th className="px-4 py-3.5">Player</th>
                    <th className="px-4 py-3.5">Method</th>
                    <th className="px-4 py-3.5">Type</th>
                    <th className="px-4 py-3.5">Amount</th>
                    <th className="px-4 py-3.5">Status</th>
                    <th className="px-5 py-3.5">Timestamp</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.items.map((p) => (
                    <tr key={p.paymentId} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3.5 font-mono text-xs font-semibold text-slate-800">
                        {p.transactionReference || `PAY-${p.paymentId}`}
                      </td>
                      <td className="px-4 py-3.5 text-xs">
                        <p className="font-mono font-semibold text-slate-700">{p.bookingReference}</p>
                        <p className="text-slate-400">{p.facilityName} · {p.courtName}</p>
                      </td>
                      <td className="px-4 py-3.5 text-xs">
                        <p className="font-medium text-slate-800">{p.userName}</p>
                        <p className="text-slate-400">{p.userEmail}</p>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-600">
                        {p.paymentMethod}
                        {p.paymentProvider && <span className="block text-slate-400">{p.paymentProvider}</span>}
                      </td>
                      <td className="px-4 py-3.5">
                        <Badge tone={p.paymentType === 'REFUND' ? 'amber' : 'gray'}>
                          {p.paymentType}
                        </Badge>
                      </td>
                      <td className="px-4 py-3.5 font-bold text-slate-900 tabular-nums">
                        {formatCurrency(p.amount)}
                      </td>
                      <td className="px-4 py-3.5">
                        <Badge tone={PAYMENT_STATUS_TONE[p.paymentStatus] || 'gray'} dot>
                          {p.paymentStatus}
                        </Badge>
                      </td>
                      <td className="px-5 py-3.5 text-xs text-slate-500">
                        {formatDate(p.paidAt || p.createdAt)} · {formatTime(p.paidAt || p.createdAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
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
