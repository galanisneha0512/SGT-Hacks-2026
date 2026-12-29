import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import PageShell from '../../../components/common/PageShell.jsx';
import Badge from '../../../components/common/Badge.jsx';
import Button from '../../../components/common/Button.jsx';
import Loader from '../../../components/common/Loader.jsx';
import { IconBell } from '../../../components/common/Icons.jsx';
import { notificationService } from '../../../services/notificationService.js';
import { matchService } from '../../../services/matchService.js';
import {
  isSoundEnabled,
  playNotificationSound,
  setSoundEnabled,
} from '../../../utils/notificationSound.js';
import { SAMPLE_NOTIFICATIONS } from '../../../utils/showcaseData.js';
import { formatDate, formatTime } from '../../../utils/formatDate.js';

export default function Notifications() {
  const [items, setItems] = useState(SAMPLE_NOTIFICATIONS);
  const [filter, setFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [soundOn, setSoundOn] = useState(() => isSoundEnabled());
  const [inviteStatus, setInviteStatus] = useState({}); // { [notificationId]: 'ACCEPTED' | 'DECLINED' }
  const [busyId, setBusyId] = useState(null);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await notificationService.my({ page: 0, size: 30 });
      setItems(res?.items?.length > 0 ? res.items : SAMPLE_NOTIFICATIONS);
      window.dispatchEvent(new Event('qc:notifications'));
    } catch {
      setItems(SAMPLE_NOTIFICATIONS);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    const syncSound = (e) => setSoundOn(Boolean(e.detail));
    const syncAuth = () => load();
    window.addEventListener('qc:sound', syncSound);
    window.addEventListener('qc:auth-changed', syncAuth);
    return () => {
      window.removeEventListener('qc:sound', syncSound);
      window.removeEventListener('qc:auth-changed', syncAuth);
    };
  }, [load]);

  function toggleSound() {
    const next = !soundOn;
    setSoundEnabled(next);
    setSoundOn(next);
    if (next) playNotificationSound({ force: true });
  }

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

  async function handleAcceptInvite(e, n) {
    e.stopPropagation();
    setError('');
    setFeedback('');
    setBusyId(n.notificationId);
    try {
      if (!String(n.notificationId).startsWith('sample-') && n.referenceId) {
        await matchService.join(n.referenceId);
        await notificationService.markRead(n.notificationId).catch(() => {});
        window.dispatchEvent(new Event('qc:notifications'));
      }
      setInviteStatus((prev) => ({ ...prev, [n.notificationId]: 'ACCEPTED' }));
      setItems((prev) =>
        prev.map((item) => (item.notificationId === n.notificationId ? { ...item, read: true } : item))
      );
      playNotificationSound();
      setFeedback('Match invite accepted! You have joined the match.');
    } catch (err) {
      setError(err.message || 'Could not accept match invite');
    } finally {
      setBusyId(null);
    }
  }

  async function handleDeclineInvite(e, n) {
    e.stopPropagation();
    setError('');
    setFeedback('');
    setBusyId(n.notificationId);
    try {
      if (!String(n.notificationId).startsWith('sample-') && n.referenceId) {
        await matchService.declineInvite(n.referenceId).catch(() => {});
        await notificationService.markRead(n.notificationId).catch(() => {});
        window.dispatchEvent(new Event('qc:notifications'));
      }
      setInviteStatus((prev) => ({ ...prev, [n.notificationId]: 'DECLINED' }));
      setItems((prev) =>
        prev.map((item) => (item.notificationId === n.notificationId ? { ...item, read: true } : item))
      );
      setFeedback('Invite declined.');
    } catch (err) {
      setError(err.message || 'Could not decline invite');
    } finally {
      setBusyId(null);
    }
  }

  const unreadCount = items.filter((n) => !n.read).length;
  const visible = filter === 'UNREAD' ? items.filter((n) => !n.read) : items;

  const isMatchInvite = (n) =>
    n.notificationType === 'MATCH' &&
    String(n.title || '').toLowerCase().includes('invite') &&
    Boolean(n.referenceId);

  return (
    <PageShell
      wide
      title="Notifications"
      subtitle="Booking, payment, match invites, and live sound alerts."
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={toggleSound}
            className={`cursor-pointer rounded-xl border px-3 py-1.5 text-xs font-bold transition active:scale-95 ${
              soundOn
                ? 'border-[#18422f] bg-[#eaf3ed] text-[#18422f]'
                : 'border-[#e4e9e6] bg-white text-[#5c6862]'
            }`}
          >
            {soundOn ? 'Sound ON' : 'Sound OFF'}
          </button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => playNotificationSound({ force: true })}
          >
            Test chime
          </Button>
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
      {feedback && (
        <div className="animate-pop-in mb-4 flex items-center justify-between rounded-xl border border-[#bdd9c7] bg-[#eaf3ed] px-4 py-3 text-sm font-medium text-[#18422f]">
          <span>✓ {feedback}</span>
          <Link to="/user/community" className="text-xs font-bold underline">
            View matches →
          </Link>
        </div>
      )}
      {error && (
        <div className="animate-pop-in mb-4 rounded-xl border border-rose-200 bg-[#fceeee] px-4 py-3 text-sm text-[#a33333]">
          {error}
        </div>
      )}

      {loading ? (
        <Loader label="Loading notifications..." />
      ) : visible.length === 0 ? (
        <div className="surface-card p-10 text-center text-sm text-[#66716b]">
          You&apos;re all caught up! No unread notifications.
        </div>
      ) : (
        <div className="space-y-3">
          {visible.map((n, i) => {
            const invite = isMatchInvite(n);
            const decision = inviteStatus[n.notificationId];
            return (
              <div
                key={n.notificationId}
                role="button"
                tabIndex={0}
                onClick={() => toggleRead(n)}
                onKeyDown={(e) => e.key === 'Enter' && toggleRead(n)}
                style={{ animationDelay: `${i * 40}ms` }}
                className="animate-fade-up play-card surface-card flex w-full cursor-pointer flex-col gap-3 px-5 py-4 text-left sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex min-w-0 items-start gap-3.5">
                  <IconBell className="mt-0.5 h-[18px] w-[18px] shrink-0 text-[#18422f]" />
                  <div className="min-w-0">
                    <p
                      className={`text-sm ${
                        n.read ? 'font-semibold text-[#4c5751]' : 'font-bold text-[#111814]'
                      }`}
                    >
                      {n.title}
                    </p>
                    {n.message && <p className="mt-0.5 text-xs text-[#66716b]">{n.message}</p>}
                    <p className="mt-0.5 text-xs text-[#66716b]">
                      {n.createdAt
                        ? `${formatDate(n.createdAt)} · ${formatTime(n.createdAt)}`
                        : 'Just now'}
                    </p>

                    {/* Match Invite Accept / Decline Actions */}
                    {invite && (
                      <div className="mt-3 flex flex-wrap items-center gap-2">
                        {decision === 'ACCEPTED' ? (
                          <Badge tone="green">Invite accepted ✓</Badge>
                        ) : decision === 'DECLINED' ? (
                          <Badge tone="gray">Declined</Badge>
                        ) : (
                          <>
                            <Button
                              size="sm"
                              disabled={busyId === n.notificationId}
                              onClick={(e) => handleAcceptInvite(e, n)}
                            >
                              {busyId === n.notificationId ? 'Joining...' : 'Accept invite'}
                            </Button>
                            <Button
                              variant="secondary"
                              size="sm"
                              disabled={busyId === n.notificationId}
                              onClick={(e) => handleDeclineInvite(e, n)}
                            >
                              Decline
                            </Button>
                          </>
                        )}
                      </div>
                    )}
                  </div>
                </div>
                {!n.read ? (
                  <Badge tone="sage">Unread</Badge>
                ) : (
                  <span className="text-[11px] font-medium text-[#8a948e]">Read</span>
                )}
              </div>
            );
          })}
        </div>
      )}
    </PageShell>
  );
}
