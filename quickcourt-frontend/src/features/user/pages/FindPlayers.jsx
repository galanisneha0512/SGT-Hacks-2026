import { useState } from 'react';
import PageShell from '../../../components/common/PageShell.jsx';
import Badge from '../../../components/common/Badge.jsx';
import Button from '../../../components/common/Button.jsx';
import Modal from '../../../components/common/Modal.jsx';
import MiniCalendar from '../../../components/common/MiniCalendar.jsx';
import { SAMPLE_PLAYERS, SPORTS_CATALOG } from '../../../utils/showcaseData.js';

function todayIso() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate()
  ).padStart(2, '0')}`;
}

export default function FindPlayers() {
  const [sport, setSport] = useState('');
  const [skill, setSkill] = useState('');
  const [location, setLocation] = useState('');
  const [preferredDate, setPreferredDate] = useState(() => todayIso());
  const [availableOnly, setAvailableOnly] = useState(false);
  const [invitedIds, setInvitedIds] = useState([]);
  const [selected, setSelected] = useState(null);

  const players = SAMPLE_PLAYERS.filter((p) => {
    if (sport && p.sport !== sport) return false;
    if (skill && p.skill !== skill) return false;
    if (location && !p.area.toLowerCase().includes(location.toLowerCase())) return false;
    if (availableOnly && !p.online) return false;
    return true;
  });

  function toggleInvite(id) {
    setInvitedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  }

  return (
    <PageShell
      wide
      title="Find players"
      subtitle="Meet local players who match your game. Sample profiles are for demonstration."
      actions={
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setAvailableOnly((v) => !v)}
            className={`inline-flex cursor-pointer items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-bold transition active:scale-95 ${
              availableOnly
                ? 'border-[#18422f] bg-[#eaf3ed] text-[#18422f]'
                : 'border-[#e4e9e6] bg-white text-[#4c5751] hover:bg-[#f7faf8]'
            }`}
          >
            <span className={`h-2 w-2 rounded-full ${availableOnly ? 'bg-[#18422f] animate-pulse-soft' : 'bg-[#aeb8b2]'}`} />
            Available now
          </button>
          <MiniCalendar value={preferredDate} onChange={setPreferredDate} align="right" />
        </div>
      }
    >
      <div className="animate-fade-up surface-card mb-6 grid gap-4 p-4 sm:grid-cols-2 lg:grid-cols-3">
        <label className="block space-y-1.5">
          <span className="text-xs font-bold text-[#111814]">Sport</span>
          <select
            value={sport}
            onChange={(e) => setSport(e.target.value)}
            className="w-full rounded-xl border border-[#e4e9e6] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#18422f]"
          >
            <option value="">All sports</option>
            {SPORTS_CATALOG.map((s) => (
              <option key={s.name} value={s.name}>
                {s.name}
              </option>
            ))}
          </select>
        </label>

        <label className="block space-y-1.5">
          <span className="text-xs font-bold text-[#111814]">Skill</span>
          <select
            value={skill}
            onChange={(e) => setSkill(e.target.value)}
            className="w-full rounded-xl border border-[#e4e9e6] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#18422f]"
          >
            <option value="">All levels</option>
            <option value="Beginner">Beginner</option>
            <option value="Intermediate">Intermediate</option>
            <option value="Advanced">Advanced</option>
          </select>
        </label>

        <label className="block space-y-1.5">
          <span className="text-xs font-bold text-[#111814]">Location</span>
            <input
            type="text"
            placeholder="e.g. Bandra, Juhu, Powai..."
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            className="w-full rounded-xl border border-[#e4e9e6] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#18422f]"
          />
        </label>
      </div>

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {players.map((p, i) => {
          const invited = invitedIds.includes(p.id);
          return (
            <div
              key={p.id}
              style={{ animationDelay: `${i * 45}ms` }}
              className="animate-fade-up play-card surface-card flex flex-col justify-between space-y-4 p-5"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between">
                  <div className="relative grid h-12 w-12 place-items-center rounded-full bg-[#eaf3ed] text-sm font-bold text-[#18422f]">
                    {p.initials}
                    {p.online && (
                      <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full bg-emerald-500 ring-2 ring-white" />
                    )}
                  </div>
                  <Badge tone="sage">{p.skill}</Badge>
                </div>
                <div>
                  <h3 className="text-[15px] font-extrabold text-[#111814]">{p.name}</h3>
                  <p className="mt-0.5 text-xs text-[#66716b]">
                    {p.area} · {p.sport}
                  </p>
                </div>
                <p className="line-clamp-2 text-xs leading-relaxed text-[#4f5b55]">{p.bio}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button variant="secondary" size="sm" onClick={() => setSelected(p)}>
                  View profile
                </Button>
                <Button
                  variant={invited ? 'sage' : 'primary'}
                  size="sm"
                  onClick={() => toggleInvite(p.id)}
                >
                  {invited ? 'Invite sent ✓' : 'Invite to play'}
                </Button>
              </div>
            </div>
          );
        })}
      </div>

      <Modal
        open={Boolean(selected)}
        title={selected?.name || ''}
        subtitle={selected ? `${selected.area} · ${selected.sport}` : ''}
        onClose={() => setSelected(null)}
        maxWidth="max-w-md"
      >
        {selected && (
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="grid h-12 w-12 place-items-center rounded-full bg-[#eaf3ed] text-sm font-bold text-[#18422f]">
                {selected.initials}
              </div>
              <Badge tone="sage">{selected.skill}</Badge>
            </div>
            <p className="text-sm leading-relaxed text-[#4f5b55]">{selected.bio}</p>
            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setSelected(null)}>
                Close
              </Button>
              <Button
                onClick={() => {
                  toggleInvite(selected.id);
                  setSelected(null);
                }}
              >
                {invitedIds.includes(selected.id) ? 'Cancel invite' : 'Invite to play'}
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </PageShell>
  );
}
