import { useCallback, useEffect, useState } from 'react';
import PageShell from '../../../components/common/PageShell.jsx';
import Badge from '../../../components/common/Badge.jsx';
import Button from '../../../components/common/Button.jsx';
import Loader from '../../../components/common/Loader.jsx';
import { IconBell } from '../../../components/common/Icons.jsx';
import { notificationService } from '../../../services/notificationService.js';
import { SAMPLE_NOTIFICATIONS } from '../../../utils/showcaseData.js';
import { formatDate, formatTime } from '../../../utils/formatDate.js';

export default function Notifications() {
  const [items, setItems] = useState(SAMPLE_NOTIFICATIONS);
  const [filter, setFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await notificationService.my({ page: 0, size: 20 });
      setItems(res?.items?.length > 0 ? res.items : SAMPLE_NOTIFICATIONS);
    } catch {
      setItems(SAMPLE_NOTIFICATIONS);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function toggleRead(n) {
    const id = n.notificationId;
    const willBeRead = !n.read;
    setItems((prev) =>
      prev.map((item) => (item.notificationId === id ? { ...item, read: willBeRead } : item))
    );
    if (willBeRead && !String(id).startsWith('sample-')) {
      try {
        await notificationService.markRead(id);
        window.dispatchEvent(new Event('qc:notifications'));
      } catch {
        // ignore if offline
      }
    }
  }

  async function markAllRead() {
    setItems((prev) => prev.map((n) => ({ ...n, read: true })));
    try {
      await notificationService.markAllRead();
      window.dispatchEvent(new Event('qc:notifications'));
    } catch {
      // ignore if offline
    }
  }

  const unreadCount = items.filter((n) => !n.read).length;
  const visible = filter === 'UNREAD' ? items.filter((n) => !n.read) : items;

  return (
    <PageShell
      wide
      title="Notifications"
      subtitle="Booking, payment and community updates from this session."
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl border border-[#e4e9e6] bg-[#f7faf8] p-1">
            {[
              ['ALL', `All (${items.length})`],
              ['UNREAD', `Unread (${unreadCount})`],
            ].map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => setFilter(val)}
                className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                  filter === val
                    ? 'bg-[#18422f] text-white'
                    : 'text-[#5c6862] hover:text-[#111814]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          <Button variant="secondary" size="sm" onClick={markAllRead}>
            Mark all as read
          </Button>
        </div>
      }
    >
      {loading ? (
        <Loader label="Loading notifications..." />
      ) : visible.length === 0 ? (
        <div className="surface-card p-10 text-center text-sm text-[#66716b]">
          You&apos;re all caught up! No unread notifications.
        </div>
      ) : (
        <div className="space-y-3">
          {visible.map((n, i) => (
            <button
              key={n.notificationId}
              type="button"
              onClick={() => toggleRead(n)}
              style={{ animationDelay: `${i * 40}ms` }}
              className="animate-fade-up play-card surface-card flex w-full cursor-pointer items-center justify-between gap-4 px-5 py-4 text-left"
            >
              <div className="flex min-w-0 items-start gap-3.5">
                <IconBell className="mt-0.5 h-[18px] w-[18px] shrink-0 text-[#4a5650]" />
                <div className="min-w-0">
                  <p className={`text-sm ${n.read ? 'font-semibold text-[#4c5751]' : 'font-bold text-[#111814]'}`}>
                    {n.title}
                  </p>
                  {n.message && <p className="mt-0.5 text-xs text-[#66716b]">{n.message}</p>}
                  <p className="mt-0.5 text-xs text-[#66716b]">
                    {n.createdAt ? `${formatDate(n.createdAt)} · ${formatTime(n.createdAt)}` : 'Just now'}
                  </p>
                </div>
              </div>
              {!n.read ? (
                <Badge tone="sage">Unread</Badge>
              ) : (
                <span className="text-[11px] font-medium text-[#8a948e]">Read</span>
              )}
            </button>
          ))}
        </div>
      )}
    </PageShell>
  );
}
