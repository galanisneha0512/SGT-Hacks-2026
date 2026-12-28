import { useCallback, useEffect, useState } from 'react';
import PageShell from '../../../components/common/PageShell.jsx';
import Badge from '../../../components/common/Badge.jsx';
import Button from '../../../components/common/Button.jsx';
import Loader from '../../../components/common/Loader.jsx';
import Pagination from '../../../components/common/Pagination.jsx';
import EmptyState from '../../../components/common/EmptyState.jsx';
import { notificationService } from '../../../services/notificationService.js';
import { formatDate, formatTime } from '../../../utils/formatDate.js';

const TYPE_TONE = {
  BOOKING: 'green',
  PAYMENT: 'blue',
  MATCH: 'violet',
  SYSTEM: 'gray',
};

export default function Notifications() {
  const [page, setPage] = useState(0);
  const [data, setData] = useState({ items: [], totalPages: 0, totalItems: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await notificationService.my({ page, size: 15 });
      setData(res || { items: [], totalPages: 0, totalItems: 0 });
    } catch (err) {
      setError(err.message || 'Failed to load notifications');
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    load();
  }, [load]);

  async function markRead(id) {
    try {
      await notificationService.markRead(id);
      await load();
    } catch (err) {
      setError(err.message || 'Failed to mark as read');
    }
  }

  async function markAllRead() {
    try {
      await notificationService.markAllRead();
      await load();
    } catch (err) {
      setError(err.message || 'Failed to mark all as read');
    }
  }

  return (
    <PageShell
      eyebrow="Inbox"
      title="Notifications"
      subtitle="Booking confirmations, payment receipts, and platform updates."
      actions={
        data.items.some((n) => !n.read) && (
          <Button variant="secondary" size="sm" onClick={markAllRead}>
            Mark all as read
          </Button>
        )
      }
    >
      {error && (
        <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {loading ? (
        <Loader label="Loading notifications..." />
      ) : data.items.length === 0 ? (
        <EmptyState
          icon="🔔"
          title="All caught up"
          description="You have no notifications yet."
        />
      ) : (
        <>
          <div className="space-y-2.5">
            {data.items.map((n) => (
              <div
                key={n.notificationId}
                className={`surface-card flex flex-wrap items-start justify-between gap-3 p-4 ${
                  !n.read ? 'border-brand-200 bg-brand-50/40' : ''
                }`}
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    {!n.read && <span className="h-2 w-2 rounded-full bg-brand-600" />}
                    <p className="text-sm font-bold text-slate-900">{n.title}</p>
                    <Badge tone={TYPE_TONE[n.notificationType] || 'gray'}>
                      {n.notificationType}
                    </Badge>
                  </div>
                  <p className="text-sm text-slate-600">{n.message}</p>
                  <p className="text-xs text-slate-400">
                    {formatDate(n.createdAt)} · {formatTime(n.createdAt)}
                  </p>
                </div>
                {!n.read && (
                  <Button size="sm" variant="ghost" onClick={() => markRead(n.notificationId)}>
                    Mark read
                  </Button>
                )}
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
    </PageShell>
  );
}
