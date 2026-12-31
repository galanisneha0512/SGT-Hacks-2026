import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import PageShell from '../../../components/common/PageShell.jsx';
import Badge from '../../../components/common/Badge.jsx';
import Button from '../../../components/common/Button.jsx';
import Modal from '../../../components/common/Modal.jsx';
import MiniCalendar from '../../../components/common/MiniCalendar.jsx';
import Loader from '../../../components/common/Loader.jsx';
import { useAuth } from '../../../hooks/useAuth.js';
import { userService } from '../userService.js';
import { matchService } from '../../../services/matchService.js';
import { SAMPLE_PLAYERS, SPORTS_CATALOG } from '../../../utils/showcaseData.js';
import { formatDate, formatTime } from '../../../utils/formatDate.js';

function todayIso() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate()
  ).padStart(2, '0')}`;
}

function getInitials(name = '') {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase() || 'PL';
}

export default function FindPlayers() {
  const { user } = useAuth();
  const [skill, setSkill] = useState('');
  const [query, setQuery] = useState('');
  const [preferredDate, setPreferredDate] = useState(() => todayIso());
  const [livePlayers, setLivePlayers] = useState(null);
  const [openMatches, setOpenMatches] = useState([]);
  const [loading, setLoading] = useState(false);

  const [invitedIds, setInvitedIds] = useState([]);
  const [inviteTarget, setInviteTarget] = useState(null);
  const [selectedMatchId, setSelectedMatchId] = useState('');
  const [inviteNote, setInviteNote] = useState('');
  const [sending, setSending] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  const loadData = useCallback(async () => {
    if (!user) {
      setLivePlayers(null);
      return;
    }
    setLoading(true);
    try {
      const [playersRes, matchesRes] = await Promise.all([
        userService.players({
          skillLevel: skill || undefined,
          query: query.trim() || undefined,
        }),
        matchService.list({ status: 'OPEN', page: 0, size: 20 }).catch(() => ({ items: [] })),
      ]);
      setLivePlayers(playersRes || []);
      const openList = (matchesRes?.items || []).map((x) => x.match || x);
      setOpenMatches(openList);
      if (openList.length > 0 && !selectedMatchId) {
        setSelectedMatchId(String(openList[0].matchId));
      }
    } catch {
      setLivePlayers(null);
    } finally {
      setLoading(false);
    }
  }, [user, skill, query]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const players = livePlayers
    ? livePlayers.map((p) => ({
        id: p.userId,
        userId: p.userId,
        name: p.fullName,
        initials: getInitials(p.fullName),
        skill: p.skillLevel || 'ALL',
        area: 'QuickCourt player',
        sport: 'Open to matches',
        bio: 'Verified QuickCourt member ready to join your next open game.',
        isLive: true,
      }))
    : SAMPLE_PLAYERS.filter((p) => {
        if (skill && p.skill.toUpperCase() !== skill.toUpperCase()) return false;
        if (query && !`${p.name} ${p.area} ${p.sport}`.toLowerCase().includes(query.toLowerCase())) {
          return false;
        }
        return true;
      });

  function openInviteModal(player) {
    setError('');
    setFeedback('');
    setInviteNote('');
    setInviteTarget(player);
  }

  async function sendInvite(e) {
    e.preventDefault();
    if (!inviteTarget) return;
    setError('');
    setSending(true);

    try {
      if (inviteTarget.isLive && selectedMatchId) {
        await matchService.invite(selectedMatchId, {
          invitedUserId: inviteTarget.userId,
          note: inviteNote.trim() || undefined,
        });
        setFeedback(`Invite sent to ${inviteTarget.name}! They will get a notification with an Accept button.`);
      } else {
        setFeedback(`Demo invite sent to ${inviteTarget.name}! Sign in to send live match invites.`);
      }
      setInvitedIds((prev) => (prev.includes(inviteTarget.id) ? prev : [...prev, inviteTarget.id]));
      setInviteTarget(null);
      window.dispatchEvent(new Event('qc:notifications'));
    } catch (err) {
      setError(err.message || 'Could not send invite');
    } finally {
      setSending(false);
    }
  }

  return (
    <PageShell
      wide
      title="Find players"
      subtitle={
        livePlayers
          ? 'Invite registered QuickCourt players directly into your open match.'
          : 'Preview player profiles — sign in to invite real players.'
      }
      actions={<MiniCalendar value={preferredDate} onChange={setPreferredDate} align="right" />}
    >
      {!user && (
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#cde2d6] bg-[#eaf3ed] px-4 py-3.5">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-wider text-[#18422f]">
              Player feature · Guest preview
            </p>
            <p className="mt-0.5 text-xs text-[#3b4741]">
              Sign in with a <strong>Player</strong> account to see real QuickCourt players and send live match invites.
            </p>
          </div>
          <div className="flex gap-2">
            <Link to="/login" state={{ from: '/user/find-players' }}>
              <Button size="sm">Sign in</Button>
            </Link>
            <Link to="/register">
              <Button variant="secondary" size="sm">Create account</Button>
            </Link>
          </div>
        </div>
      )}

      {user && String(user.role || '').toUpperCase() !== 'PLAYER' && (
        <div className="mb-5 rounded-2xl border border-[#ecd8b0] bg-[#fcf4e6] px-4 py-3 text-xs text-[#8a5a10]">
          You are signed in as <strong>{user.role}</strong>. Find Players is designed for{' '}
          <strong>Player</strong> accounts inviting teammates to open matches.
        </div>
      )}

      {feedback && (
        <div className="animate-pop-in mb-4 rounded-xl border border-[#bdd9c7] bg-[#eaf3ed] px-4 py-3 text-sm font-medium text-[#18422f]">
          ✓ {feedback}
        </div>
      )}
      {error && (
        <div className="animate-pop-in mb-4 rounded-xl border border-rose-200 bg-[#fceeee] px-4 py-3 text-sm text-[#a33333]">
          {error}
        </div>
      )}

      <div className="animate-fade-up surface-card mb-6 grid gap-4 p-4 sm:grid-cols-2">
        <label className="block space-y-1.5">
          <span className="text-xs font-bold text-[#111814]">Search player</span>
          <input
            type="text"
            placeholder="Search by name..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full rounded-xl border border-[#e4e9e6] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#18422f]"
          />
        </label>

        <label className="block space-y-1.5">
          <span className="text-xs font-bold text-[#111814]">Skill level</span>
          <select
            value={skill}
            onChange={(e) => setSkill(e.target.value)}
            className="w-full rounded-xl border border-[#e4e9e6] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#18422f]"
          >
            <option value="">All levels</option>
            <option value="BEGINNER">Beginner</option>
            <option value="INTERMEDIATE">Intermediate</option>
            <option value="ADVANCED">Advanced</option>
          </select>
        </label>
      </div>

      {loading ? (
        <Loader label="Finding players..." />
      ) : players.length === 0 ? (
        <div className="surface-card p-10 text-center text-sm text-[#66716b]">
          No players match this filter yet.
        </div>
      ) : (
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
                      {p.isLive && (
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
                <Button
                  className="qc-btn-glow w-full"
                  variant={invited ? 'sage' : 'primary'}
                  size="sm"
                  onClick={() => openInviteModal(p)}
                >
                  {invited ? 'Invite sent ✓' : 'Invite to match'}
                </Button>
              </div>
            );
          })}
        </div>
      )}

      {/* Invite Player to Match Modal */}
      <Modal
        open={Boolean(inviteTarget)}
        title={inviteTarget ? `Invite ${inviteTarget.name}` : 'Invite player'}
        subtitle="They will receive an instant notification with Accept / Decline buttons."
        onClose={() => setInviteTarget(null)}
        maxWidth="max-w-md"
      >
        <form onSubmit={sendInvite} className="space-y-4">
          {inviteTarget?.isLive ? (
            openMatches.length === 0 ? (
              <div className="rounded-xl border border-[#ecd8b0] bg-[#fcf4e6] p-4 text-xs text-[#8a5a10]">
                No open matches available right now.{' '}
                <Link to="/user/community" className="font-bold underline">
                  Create an open match first →
                </Link>
              </div>
            ) : (
              <label className="block space-y-1.5">
                <span className="text-xs font-bold text-[#111814]">Select open match</span>
                <select
                  required
                  value={selectedMatchId}
                  onChange={(e) => setSelectedMatchId(e.target.value)}
                  className="w-full rounded-xl border border-[#e4e9e6] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#18422f]"
                >
                  {openMatches.map((m) => (
                    <option key={m.matchId} value={m.matchId}>
                      {m.title} · {m.facilityName} ({formatDate(m.startTime)} {formatTime(m.startTime)})
                    </option>
                  ))}
                </select>
              </label>
            )
          ) : (
            <p className="text-xs text-[#66716b]">
              Available sports: {SPORTS_CATALOG.map((s) => s.name).join(', ')}.
            </p>
          )}

          <label className="block space-y-1.5">
            <span className="text-xs font-bold text-[#111814]">Message (optional)</span>
            <input
              type="text"
              maxLength={200}
              placeholder="Hey! Need 1 more player for doubles tonight."
              value={inviteNote}
              onChange={(e) => setInviteNote(e.target.value)}
              className="w-full rounded-xl border border-[#e4e9e6] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#18422f]"
            />
          </label>

          <div className="flex justify-end gap-2">
            <Button variant="secondary" type="button" onClick={() => setInviteTarget(null)}>
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={sending || (inviteTarget?.isLive && openMatches.length === 0)}
            >
              {sending ? 'Sending...' : 'Send Invite'}
            </Button>
          </div>
        </form>
      </Modal>
    </PageShell>
  );
}
