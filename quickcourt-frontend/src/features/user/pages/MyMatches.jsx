import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import PageShell from '../../../components/common/PageShell.jsx';
import Badge from '../../../components/common/Badge.jsx';
import Button from '../../../components/common/Button.jsx';
import Loader from '../../../components/common/Loader.jsx';
import { useAuth } from '../../../hooks/useAuth.js';
import { matchService } from '../../../services/matchService.js';
import { SAMPLE_MATCHES } from '../../../utils/showcaseData.js';
import { formatDate, formatTime } from '../../../utils/formatDate.js';

export default function MyMatches() {
  const { user } = useAuth();
  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [offline, setOffline] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    if (!user) {
      setMatches(SAMPLE_MATCHES);
      setOffline(true);
      setLoading(false);
      return;
    }
    try {
      const res = await matchService.my();
      setMatches(
        (res || []).map((item) => {
          const m = item.match || item;
          return {
            id: m.matchId,
            sport: m.sportName,
            title: m.title,
            venue: m.facilityName,
            dateLabel: `${formatDate(m.startTime)} · ${formatTime(m.startTime)}`,
            joined: m.joinedPlayers,
            maxPlayers: m.maxPlayers,
            pricePerPlayer: Math.round(Number(item.estimatedSplitCostPerPlayer || m.entryFee || 0)),
            matchStatus: m.matchStatus,
            hostUserId: m.hostUserId,
            isLive: true,
          };
        })
      );
      setOffline(false);
    } catch {
      setMatches(SAMPLE_MATCHES);
      setOffline(true);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    load();
  }, [load]);

  async function leaveOrCancel(m) {
    if (!m.isLive) return;
    if (user && m.hostUserId === user.userId) {
      await matchService.cancel(m.id);
    } else {
      await matchService.leave(m.id);
    }
    await load();
  }

  return (
    <PageShell
      wide
      title="My matches"
      subtitle={offline ? 'Sample preview — sign in when backend is online for live matches.' : "Games you've hosted or joined."}
      actions={
        <Link to="/user/community">
          <Button>Browse open matches →</Button>
        </Link>
      }
    >
      {loading ? (
        <Loader label="Loading your matches..." />
      ) : matches.length === 0 ? (
        <div className="surface-card p-10 text-center text-sm text-[#66716b]">
          You haven&apos;t joined or hosted any matches yet.
        </div>
      ) : (
        <div className="grid gap-5 lg:grid-cols-2">
          {matches.map((m) => {
            const pct = Math.min(100, Math.round((m.joined / Math.max(1, m.maxPlayers)) * 100));
            const isHost = user && m.hostUserId === user.userId;
            return (
              <div key={m.id} className="surface-card space-y-3 p-6">
                <div className="flex items-center justify-between gap-2">
                  <Badge tone="sage">{m.sport}</Badge>
                  {m.matchStatus && <Badge tone={m.matchStatus === 'CANCELLED' ? 'red' : 'gray'}>{m.matchStatus}</Badge>}
                </div>
                <h3 className="text-lg font-extrabold text-[#111814]">{m.title}</h3>
                <p className="text-xs text-[#66716b]">
                  {m.venue} · {m.dateLabel}
                </p>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#e8edea]">
                  <div className="h-full rounded-full bg-[#18422f]" style={{ width: `${pct}%` }} />
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#5c6862]">{m.joined}/{m.maxPlayers} players</span>
                  <span className="font-bold text-[#18422f]">₹{m.pricePerPlayer} / player</span>
                </div>
                {m.isLive && m.matchStatus === 'OPEN' && (
                  <div className="pt-2">
                    <Button variant="dangerOutline" size="sm" onClick={() => leaveOrCancel(m)}>
                      {isHost ? 'Cancel match' : 'Leave match'}
                    </Button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </PageShell>
  );
}
