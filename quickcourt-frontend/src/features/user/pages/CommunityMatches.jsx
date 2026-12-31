import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import PageShell from '../../../components/common/PageShell.jsx';
import Badge from '../../../components/common/Badge.jsx';
import Button from '../../../components/common/Button.jsx';
import Modal from '../../../components/common/Modal.jsx';
import Input from '../../../components/common/Input.jsx';
import Loader from '../../../components/common/Loader.jsx';
import { useAuth } from '../../../hooks/useAuth.js';
import { matchService } from '../../../services/matchService.js';
import { facilityService } from '../../facilities/facilityService.js';
import { SAMPLE_MATCHES, SPORTS_CATALOG } from '../../../utils/showcaseData.js';
import { formatDate, formatTime } from '../../../utils/formatDate.js';

function normalizeApiMatch(res) {
  const m = res?.match || res;
  return {
    id: m.matchId,
    matchId: m.matchId,
    hostUserId: m.hostUserId,
    sport: m.sportName || 'Sport',
    sportId: m.sportId,
    title: m.title,
    description: m.description,
    venue: m.facilityName || 'Venue',
    venueId: m.facilityId,
    city: m.city,
    dateLabel: m.startTime ? `${formatDate(m.startTime)} · ${formatTime(m.startTime)}` : 'Upcoming',
    host: m.hostName || 'Host',
    skill: m.skillLevel || 'ALL',
    totalCost: Number(m.entryFee || 0),
    joined: m.joinedPlayers ?? 1,
    maxPlayers: m.maxPlayers ?? 4,
    spotsRemaining: res?.spotsRemaining ?? Math.max(0, (m.maxPlayers ?? 4) - (m.joinedPlayers ?? 1)),
    pricePerPlayer: Math.round(Number(res?.estimatedSplitCostPerPlayer ?? m.entryFee ?? 0)),
    matchStatus: m.matchStatus || 'OPEN',
    isLive: true,
  };
}

export default function CommunityMatches() {
  const { user } = useAuth();
  const [matches, setMatches] = useState([]);
  const [myMatchIds, setMyMatchIds] = useState([]);
  const [facilities, setFacilities] = useState([]);
  const [sports, setSports] = useState([]);
  const [offline, setOffline] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState('');

  const [filterMode, setFilterMode] = useState('ALL');
  const [selected, setSelected] = useState(null);
  const [teammates, setTeammates] = useState([]);
  const [teammatesError, setTeammatesError] = useState('');
  const [teammatesLoading, setTeammatesLoading] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);

  async function openMatchDetails(m) {
    setSelected(m);
    setTeammates([]);
    setTeammatesError('');
    if (!m.isLive || !user) return;
    setTeammatesLoading(true);
    try {
      const list = await matchService.participants(m.matchId);
      setTeammates(list || []);
    } catch (err) {
      setTeammatesError(err.message || 'Join this match to contact teammates');
    } finally {
      setTeammatesLoading(false);
    }
  }
  const [form, setForm] = useState({
    facilityId: '',
    sportId: '',
    title: '',
    description: '',
    startTime: '',
    endTime: '',
    skillLevel: 'ALL',
    maxPlayers: '4',
    entryFee: '800',
  });

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [res, myRes, facRes, sportList] = await Promise.all([
        matchService.list({ page: 0, size: 30 }),
        user ? matchService.my().catch(() => []) : Promise.resolve([]),
        facilityService.list({ page: 0, size: 50 }).catch(() => ({ items: [] })),
        facilityService.sports().catch(() => []),
      ]);
      const liveItems = (res?.items || []).map(normalizeApiMatch);
      setMatches(liveItems);
      setMyMatchIds((myRes || []).map((x) => (x.match || x).matchId));
      setFacilities(facRes?.items || []);
      setSports(sportList || []);
      setOffline(false);
      if (facRes?.items?.length && !form.facilityId) {
        setForm((p) => ({ ...p, facilityId: String(facRes.items[0].facilityId) }));
      }
      if (sportList?.length && !form.sportId) {
        setForm((p) => ({ ...p, sportId: String(sportList[0].sportId) }));
      }
    } catch (err) {
      if (err.isNetworkError || err.status === 0) {
        setOffline(true);
        setMatches(SAMPLE_MATCHES);
      } else {
        setError(err.message || 'Failed to load matches');
      }
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    load();
  }, [load]);

  async function toggleJoin(m) {
    setError('');
    if (offline || !m.isLive) {
      const exists = myMatchIds.includes(m.id);
      setMyMatchIds((prev) => (exists ? prev.filter((x) => x !== m.id) : [...prev, m.id]));
      setMatches((list) =>
        list.map((item) =>
          item.id === m.id
            ? { ...item, joined: exists ? item.joined - 1 : Math.min(item.maxPlayers, item.joined + 1) }
            : item
        )
      );
      return;
    }

    if (!user) {
      setError('Please sign in to join or leave community matches.');
      return;
    }

    setBusyId(m.matchId);
    try {
      const joined = myMatchIds.includes(m.matchId);
      if (joined) {
        await matchService.leave(m.matchId);
        await load();
      } else {
        await matchService.join(m.matchId);
        await load();
        await openMatchDetails(m);
      }
    } catch (err) {
      setError(err.message || 'Could not update match participation');
    } finally {
      setBusyId(null);
    }
  }

  async function cancelMatch(matchId) {
    setBusyId(matchId);
    setError('');
    try {
      await matchService.cancel(matchId);
      setSelected(null);
      await load();
    } catch (err) {
      setError(err.message || 'Failed to cancel match');
    } finally {
      setBusyId(null);
    }
  }

  async function createMatch(e) {
    e.preventDefault();
    setError('');

    if (offline) {
      const max = Math.max(2, Number(form.maxPlayers) || 4);
      const total = Number(form.entryFee) || 0;
      const newMatch = {
        id: `m-${Date.now()}`,
        sport: form.sportId || 'Badminton',
        title: form.title.trim(),
        venue: 'Mumbai Venue',
        dateLabel: form.startTime || 'Upcoming session',
        host: user?.fullName || 'You',
        skill: form.skillLevel,
        totalCost: total,
        joined: 1,
        maxPlayers: max,
        pricePerPlayer: Math.round(total / max),
      };
      setMatches((prev) => [newMatch, ...prev]);
      setMyMatchIds((prev) => [newMatch.id, ...prev]);
      setCreateOpen(false);
      return;
    }

    if (!user) {
      setError('Please sign in to host an open match.');
      return;
    }

    try {
      await matchService.create({
        facilityId: Number(form.facilityId),
        sportId: Number(form.sportId),
        title: form.title.trim(),
        description: form.description.trim() || null,
        startTime: form.startTime,
        endTime: form.endTime,
        skillLevel: form.skillLevel,
        maxPlayers: Number(form.maxPlayers),
        entryFee: Number(form.entryFee || 0),
      });
      setCreateOpen(false);
      await load();
    } catch (err) {
      setError(err.message || 'Failed to create match');
    }
  }

  const visible = matches.filter((m) => {
    const isJoined = myMatchIds.includes(m.matchId || m.id);
    if (filterMode === 'JOINED') return isJoined;
    if (filterMode === 'OPEN') return m.joined < m.maxPlayers && (m.matchStatus || 'OPEN') === 'OPEN';
    return true;
  });

  return (
    <PageShell
      wide
      title="Community matches"
      subtitle={
        offline
          ? 'Showing sample matches while backend is offline.'
          : 'Join live open games hosted by players on QuickCourt.'
      }
      actions={<Button onClick={() => setCreateOpen(true)}>+ Create open match</Button>}
    >
      {error && (
        <div className="mb-4 rounded-xl border border-rose-200 bg-[#fceeee] px-4 py-3 text-sm text-[#a33333]">
          {error}
        </div>
      )}

      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-xl border border-[#e4e9e6] bg-[#f7faf8] p-1">
          {[
            ['ALL', `All (${matches.length})`],
            ['OPEN', 'Open spots'],
            ['JOINED', `Joined (${myMatchIds.length})`],
          ].map(([val, label]) => (
            <button
              key={val}
              type="button"
              onClick={() => setFilterMode(val)}
              className={`cursor-pointer rounded-lg px-3.5 py-1.5 text-xs font-bold transition ${
                filterMode === val
                  ? 'bg-[#18422f] text-white shadow-xs'
                  : 'text-[#5c6862] hover:text-[#111814]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        <Button variant="secondary" size="sm" onClick={load}>
          ↻ Refresh
        </Button>
      </div>

      {loading ? (
        <Loader label="Loading community matches..." />
      ) : visible.length === 0 ? (
        <div className="surface-card p-10 text-center text-sm text-[#66716b]">
          No matches found in this view.
        </div>
      ) : (
        <div className="grid gap-5 lg:grid-cols-2">
          {visible.map((m, i) => {
            const key = m.matchId || m.id;
            const isJoined = myMatchIds.includes(key);
            const isHost = user && m.hostUserId === user.userId;
            const pct = Math.min(100, Math.round((m.joined / Math.max(1, m.maxPlayers)) * 100));
            return (
              <div
                key={key}
                style={{ animationDelay: `${i * 50}ms` }}
                className="animate-fade-up play-card surface-card flex flex-col justify-between space-y-5 p-6"
              >
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Badge tone="sage">{m.sport}</Badge>
                      {m.matchStatus && m.matchStatus !== 'OPEN' && (
                        <Badge tone={m.matchStatus === 'CANCELLED' ? 'red' : 'gray'}>{m.matchStatus}</Badge>
                      )}
                    </div>
                    <span className="text-[11px] font-semibold text-[#66716b]">
                      {Math.max(0, m.maxPlayers - m.joined)} spots left
                    </span>
                  </div>
                  <h3 className="text-lg font-extrabold text-[#111814]">{m.title}</h3>
                  <p className="text-xs text-[#66716b]">
                    {m.venue} · {m.dateLabel}
                  </p>
                  <p className="text-xs text-[#66716b]">
                    Hosted by {m.host} · {m.skill} · ₹{Number(m.totalCost).toLocaleString('en-IN')} total
                  </p>
                  <div className="space-y-2 pt-2">
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#e8edea]">
                      <div
                        className="h-full rounded-full bg-[#18422f] transition-all duration-500"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-xs">
                      <span className="tabular-nums text-[#5c6862]">
                        {m.joined}/{m.maxPlayers} players
                      </span>
                      <span className="font-bold tabular-nums text-[#18422f]">
                        ₹{m.pricePerPlayer} / player
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <Button variant="secondary" size="sm" onClick={() => openMatchDetails(m)}>
                    {isJoined || isHost ? 'Teammates & contact' : 'Match details'}
                  </Button>
                  {isHost && m.isLive && m.matchStatus === 'OPEN' ? (
                    <Button
                      variant="dangerOutline"
                      size="sm"
                      disabled={busyId === key}
                      onClick={() => cancelMatch(key)}
                    >
                      Cancel match
                    </Button>
                  ) : (
                    <Button
                      variant={isJoined ? 'sage' : 'primary'}
                      size="sm"
                      disabled={busyId === key || (m.matchStatus && m.matchStatus !== 'OPEN' && !isJoined)}
                      onClick={() => toggleJoin(m)}
                    >
                      {busyId === key ? 'Saving...' : isJoined ? 'Joined ✓' : 'Join match'}
                    </Button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal
        open={Boolean(selected)}
        title={selected?.title || ''}
        subtitle={selected ? `${selected.venue} · ${selected.dateLabel}` : ''}
        onClose={() => setSelected(null)}
        maxWidth="max-w-md"
      >
        {selected && (
          <div className="space-y-4 text-sm">
            <div className="flex flex-wrap gap-2">
              <Badge tone="sage">{selected.sport}</Badge>
              <Badge tone="gray">{selected.skill}</Badge>
            </div>
            {selected.description && <p className="text-[#4f5b55]">{selected.description}</p>}
            <p className="text-[#4f5b55]">
              Hosted by <strong>{selected.host}</strong>. Entry fee{' '}
              <strong>₹{Number(selected.totalCost).toLocaleString('en-IN')}</strong> split across{' '}
              {selected.maxPlayers} players.
            </p>

            {/* Teammates Contact Section */}
            <div className="space-y-2 rounded-xl border border-[#e4e9e6] bg-[#f7faf8] p-3.5">
              <p className="text-xs font-bold uppercase tracking-wider text-[#66716b]">
                Teammates ({teammates.length || selected.joined}/{selected.maxPlayers})
              </p>
              {teammatesLoading ? (
                <p className="text-xs text-[#66716b]">Loading teammates...</p>
              ) : teammatesError ? (
                <p className="text-xs text-[#66716b]">{teammatesError}</p>
              ) : teammates.length === 0 ? (
                <p className="text-xs text-[#66716b]">
                  Sign in and join this match to view teammate phone numbers and coordinate on WhatsApp.
                </p>
              ) : (
                <div className="space-y-2">
                  {teammates.map((t) => {
                    const digits = String(t.phone || '').replace(/\D/g, '');
                    const waPhone = digits.length === 10 ? `91${digits}` : digits;
                    const waText = encodeURIComponent(
                      `Hi ${t.fullName}! Regarding our QuickCourt match "${selected.title}" at ${selected.venue}.`
                    );
                    return (
                      <div
                        key={t.userId}
                        className="flex flex-col gap-2 rounded-lg border border-[#e4e9e6] bg-white px-3 py-2.5 text-xs"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="min-w-0">
                            <p className="font-semibold text-[#111814]">
                              {t.fullName}{' '}
                              {t.host && (
                                <span className="ml-1 rounded bg-[#eaf3ed] px-1.5 py-0.5 text-[10px] font-bold text-[#18422f]">
                                  Host
                                </span>
                              )}
                            </p>
                            <p className="text-[#66716b]">
                              {t.skillLevel || 'ALL'} · {t.phone || 'Phone not added'}
                            </p>
                            {t.email && (
                              <p className="truncate text-[#4f5b55]">{t.email}</p>
                            )}
                          </div>
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          {digits.length >= 10 && (
                            <>
                              <a
                                href={`tel:+${waPhone}`}
                                className="rounded-lg border border-[#e4e9e6] bg-[#f7faf8] px-2.5 py-1 font-semibold text-[#111814] hover:bg-[#eaf3ed]"
                              >
                                Call
                              </a>
                              <a
                                href={`https://wa.me/${waPhone}?text=${waText}`}
                                target="_blank"
                                rel="noreferrer"
                                className="rounded-lg bg-[#128C7E] px-2.5 py-1 font-semibold text-white hover:bg-[#0e7266]"
                              >
                                WhatsApp
                              </a>
                            </>
                          )}
                          {t.email && (
                            <a
                              href={`mailto:${t.email}?subject=${encodeURIComponent(`QuickCourt Match: ${selected.title}`)}`}
                              className="rounded-lg border border-[#e4e9e6] bg-white px-2.5 py-1 font-semibold text-[#18422f] hover:bg-[#eaf3ed]"
                            >
                              Email
                            </a>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
            <div className="flex flex-wrap justify-end gap-2">
              {selected.venueId && (
                <Link to={`/user/facilities/${selected.venueId}`}>
                  <Button variant="secondary" size="sm">View venue</Button>
                </Link>
              )}
              <Button
                size="sm"
                onClick={async () => {
                  const alreadyJoined = myMatchIds.includes(selected.matchId || selected.id);
                  await toggleJoin(selected);
                  if (alreadyJoined) setSelected(null);
                }}
              >
                {myMatchIds.includes(selected.matchId || selected.id) ? 'Leave match' : 'Join match'}
              </Button>
            </div>
          </div>
        )}
      </Modal>

      <Modal
        open={createOpen}
        title="Create open match"
        subtitle="Host a session for other players to join."
        onClose={() => setCreateOpen(false)}
        maxWidth="max-w-md"
      >
        <form onSubmit={createMatch} className="space-y-3.5">
          <Input
            label="Match title"
            required
            placeholder="e.g. Saturday Padel Social"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
          />
          {!offline && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="block space-y-1.5">
                <span className="text-xs font-bold text-[#111814]">Venue</span>
                <select
                  required
                  value={form.facilityId}
                  onChange={(e) => setForm({ ...form, facilityId: e.target.value })}
                  className="w-full rounded-xl border border-[#e4e9e6] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#18422f]"
                >
                  <option value="">Select venue</option>
                  {facilities.map((f) => (
                    <option key={f.facilityId} value={f.facilityId}>
                      {f.facilityName}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block space-y-1.5">
                <span className="text-xs font-bold text-[#111814]">Sport</span>
                <select
                  required
                  value={form.sportId}
                  onChange={(e) => setForm({ ...form, sportId: e.target.value })}
                  className="w-full rounded-xl border border-[#e4e9e6] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#18422f]"
                >
                  <option value="">Select sport</option>
                  {(sports.length ? sports : SPORTS_CATALOG.map((s, i) => ({ sportId: i + 1, sportName: s.name }))).map((s) => (
                    <option key={s.sportId} value={s.sportId}>
                      {s.sportName}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          )}
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Start time"
              type="datetime-local"
              required
              value={form.startTime}
              onChange={(e) => setForm({ ...form, startTime: e.target.value })}
            />
            <Input
              label="End time"
              type="datetime-local"
              required
              value={form.endTime}
              onChange={(e) => setForm({ ...form, endTime: e.target.value })}
            />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <label className="block space-y-1.5">
              <span className="text-xs font-bold text-[#111814]">Skill</span>
              <select
                value={form.skillLevel}
                onChange={(e) => setForm({ ...form, skillLevel: e.target.value })}
                className="w-full rounded-xl border border-[#e4e9e6] bg-white px-2.5 py-2.5 text-sm outline-none focus:border-[#18422f]"
              >
                <option value="ALL">All</option>
                <option value="BEGINNER">Beginner</option>
                <option value="INTERMEDIATE">Intermediate</option>
                <option value="ADVANCED">Advanced</option>
              </select>
            </label>
            <Input
              label="Players"
              type="number"
              min="2"
              required
              value={form.maxPlayers}
              onChange={(e) => setForm({ ...form, maxPlayers: e.target.value })}
            />
            <Input
              label="Fee (₹)"
              type="number"
              min="0"
              value={form.entryFee}
              onChange={(e) => setForm({ ...form, entryFee: e.target.value })}
            />
          </div>
          <textarea
            rows={2}
            placeholder="Optional description or rules..."
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            className="w-full rounded-xl border border-[#e4e9e6] bg-white px-3 py-2 text-sm outline-none focus:border-[#18422f]"
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Publish match</Button>
          </div>
        </form>
      </Modal>
    </PageShell>
  );
}
