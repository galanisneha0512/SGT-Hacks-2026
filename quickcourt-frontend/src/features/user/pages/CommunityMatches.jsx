import { useState } from 'react';
import { Link } from 'react-router-dom';
import PageShell from '../../../components/common/PageShell.jsx';
import Badge from '../../../components/common/Badge.jsx';
import Button from '../../../components/common/Button.jsx';
import Modal from '../../../components/common/Modal.jsx';
import Input from '../../../components/common/Input.jsx';
import { SAMPLE_MATCHES, SPORTS_CATALOG } from '../../../utils/showcaseData.js';

export default function CommunityMatches() {
  const [matches, setMatches] = useState(SAMPLE_MATCHES);
  const [joinedIds, setJoinedIds] = useState([]);
  const [filterMode, setFilterMode] = useState('ALL');
  const [selected, setSelected] = useState(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState({
    title: '',
    sport: 'Pickleball',
    venue: '',
    dateLabel: '',
    skill: 'All levels',
    maxPlayers: '4',
    totalCost: '1200',
  });

  function toggleJoin(id) {
    setJoinedIds((prev) => {
      const exists = prev.includes(id);
      setMatches((list) =>
        list.map((m) =>
          m.id === id
            ? { ...m, joined: exists ? m.joined - 1 : Math.min(m.maxPlayers, m.joined + 1) }
            : m
        )
      );
      return exists ? prev.filter((x) => x !== id) : [...prev, id];
    });
  }

  function createMatch(e) {
    e.preventDefault();
    const max = Math.max(2, Number(form.maxPlayers) || 4);
    const total = Number(form.totalCost) || 0;
    const newMatch = {
      id: `m-${Date.now()}`,
      sport: form.sport,
      title: form.title.trim(),
      venue: form.venue.trim(),
      dateLabel: form.dateLabel.trim() || 'Upcoming session',
      host: 'You',
      skill: form.skill,
      totalCost: total,
      joined: 1,
      maxPlayers: max,
      pricePerPlayer: Math.round(total / max),
    };
    setMatches((prev) => [newMatch, ...prev]);
    setJoinedIds((prev) => [newMatch.id, ...prev]);
    setCreateOpen(false);
    setForm({
      title: '',
      sport: 'Pickleball',
      venue: '',
      dateLabel: '',
      skill: 'All levels',
      maxPlayers: '4',
      totalCost: '1200',
    });
  }

  const visible = matches.filter((m) => {
    if (filterMode === 'JOINED') return joinedIds.includes(m.id);
    if (filterMode === 'OPEN') return m.joined < m.maxPlayers;
    return true;
  });

  return (
    <PageShell
      wide
      title="Community matches"
      subtitle="Join an open game or create your own. Changes last for this session."
      actions={<Button onClick={() => setCreateOpen(true)}>+ Create open match</Button>}
    >
      {/* Filter Toggle Pills */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-xl border border-[#e4e9e6] bg-[#f7faf8] p-1">
          {[
            ['ALL', `All (${matches.length})`],
            ['OPEN', 'Open spots'],
            ['JOINED', `Joined (${joinedIds.length})`],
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
      </div>

      {visible.length === 0 ? (
        <div className="surface-card p-10 text-center text-sm text-[#66716b]">
          No matches in this tab yet.{' '}
          <button
            type="button"
            onClick={() => setFilterMode('ALL')}
            className="cursor-pointer font-bold text-[#18422f] hover:underline"
          >
            Show all matches
          </button>
        </div>
      ) : (
        <div className="grid gap-5 lg:grid-cols-2">
          {visible.map((m, i) => {
            const isJoined = joinedIds.includes(m.id);
            const pct = Math.min(100, Math.round((m.joined / m.maxPlayers) * 100));
            return (
              <div
                key={m.id}
                style={{ animationDelay: `${i * 50}ms` }}
                className="animate-fade-up play-card surface-card flex flex-col justify-between space-y-5 p-6"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <Badge tone="sage">{m.sport}</Badge>
                    <span className="text-[11px] font-semibold text-[#66716b]">
                      {m.maxPlayers - m.joined} spots left
                    </span>
                  </div>
                  <h3 className="text-lg font-extrabold text-[#111814]">{m.title}</h3>
                  <p className="text-xs text-[#66716b]">
                    {m.venue} · {m.dateLabel}
                  </p>
                  <p className="text-xs text-[#66716b]">
                    Hosted by {m.host} · {m.skill} · ₹{m.totalCost.toLocaleString('en-IN')} total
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
                  <Button variant="secondary" size="sm" onClick={() => setSelected(m)}>
                    Match details
                  </Button>
                  <Button
                    variant={isJoined ? 'sage' : 'primary'}
                    size="sm"
                    onClick={() => toggleJoin(m.id)}
                  >
                    {isJoined ? 'Joined ✓' : 'Join match'}
                  </Button>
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
            <p className="text-[#4f5b55]">
              Hosted by <strong>{selected.host}</strong>. Court cost of{' '}
              <strong>₹{selected.totalCost.toLocaleString('en-IN')}</strong> split across{' '}
              {selected.maxPlayers} players (₹{selected.pricePerPlayer} each).
            </p>
            <div className="flex flex-wrap justify-end gap-2">
              {selected.venueId && (
                <Link to={`/user/facilities/${selected.venueId}`}>
                  <Button variant="secondary" size="sm">View venue</Button>
                </Link>
              )}
              <Button
                size="sm"
                onClick={() => {
                  toggleJoin(selected.id);
                  setSelected(null);
                }}
              >
                {joinedIds.includes(selected.id) ? 'Leave match' : 'Join match'}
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
          <div className="grid grid-cols-2 gap-3">
            <label className="block space-y-1.5">
              <span className="text-xs font-bold text-[#111814]">Sport</span>
              <select
                value={form.sport}
                onChange={(e) => setForm({ ...form, sport: e.target.value })}
                className="w-full rounded-xl border border-[#e4e9e6] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#18422f]"
              >
                {SPORTS_CATALOG.map((s) => (
                  <option key={s.name}>{s.name}</option>
                ))}
              </select>
            </label>
            <label className="block space-y-1.5">
              <span className="text-xs font-bold text-[#111814]">Skill</span>
              <select
                value={form.skill}
                onChange={(e) => setForm({ ...form, skill: e.target.value })}
                className="w-full rounded-xl border border-[#e4e9e6] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#18422f]"
              >
                <option>All levels</option>
                <option>Beginner</option>
                <option>Intermediate</option>
                <option>Advanced</option>
              </select>
            </label>
          </div>
          <Input
            label="Venue"
            required
            placeholder="e.g. Dink & Drive Club"
            value={form.venue}
            onChange={(e) => setForm({ ...form, venue: e.target.value })}
          />
          <Input
            label="Date & time"
            placeholder="e.g. Sat, 2 Jan · 7:00 pm"
            value={form.dateLabel}
            onChange={(e) => setForm({ ...form, dateLabel: e.target.value })}
          />
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Max players"
              type="number"
              min="2"
              value={form.maxPlayers}
              onChange={(e) => setForm({ ...form, maxPlayers: e.target.value })}
            />
            <Input
              label="Total cost (₹)"
              type="number"
              min="0"
              value={form.totalCost}
              onChange={(e) => setForm({ ...form, totalCost: e.target.value })}
            />
          </div>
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
