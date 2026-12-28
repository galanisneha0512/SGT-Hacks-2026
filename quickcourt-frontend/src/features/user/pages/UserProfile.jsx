import { useState } from 'react';
import { Link } from 'react-router-dom';
import PageShell from '../../../components/common/PageShell.jsx';
import Input from '../../../components/common/Input.jsx';
import Button from '../../../components/common/Button.jsx';
import ToggleSwitch from '../../../components/common/ToggleSwitch.jsx';
import { useAuth } from '../../../hooks/useAuth.js';
import { applyThemeMode, getThemeMode } from '../../../utils/clientStore.js';
import { SPORTS_CATALOG } from '../../../utils/showcaseData.js';

export default function UserProfile() {
  const { user, logout } = useAuth();
  const [darkMode, setDarkMode] = useState(() => getThemeMode() === 'dark');
  const [form, setForm] = useState({
    fullName: user?.fullName || 'Player',
    phone: user?.phone || '',
    preferredSport: 'Badminton',
    skillLevel: 'Intermediate',
  });
  const [prefs, setPrefs] = useState({
    availableToPlay: true,
    matchAlerts: true,
    publicProfile: true,
  });
  const [saved, setSaved] = useState(false);

  function save(e) {
    e.preventDefault();
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  }

  return (
    <PageShell
      wide
      title="Your profile"
      subtitle="Manage your personal details, playing preferences, and notifications."
    >
      <form onSubmit={save} className="animate-fade-up max-w-5xl space-y-6">
        <div className="surface-card space-y-5 p-6">
          <div className="grid gap-5 sm:grid-cols-2">
            <Input
              label="Name"
              value={form.fullName}
              onChange={(e) => setForm({ ...form, fullName: e.target.value })}
            />
            <Input
              label="Contact phone"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
            />
            <label className="block space-y-1.5">
              <span className="block text-xs font-bold text-[#111814]">Preferred sport</span>
              <select
                value={form.preferredSport}
                onChange={(e) => setForm({ ...form, preferredSport: e.target.value })}
                className="w-full rounded-xl border border-[#e4e9e6] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#18422f]"
              >
                {SPORTS_CATALOG.map((s) => (
                  <option key={s.name}>{s.name}</option>
                ))}
              </select>
            </label>
            <label className="block space-y-1.5">
              <span className="block text-xs font-bold text-[#111814]">Skill level</span>
              <select
                value={form.skillLevel}
                onChange={(e) => setForm({ ...form, skillLevel: e.target.value })}
                className="w-full rounded-xl border border-[#e4e9e6] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#18422f]"
              >
                <option>Beginner</option>
                <option>Intermediate</option>
                <option>Advanced</option>
              </select>
            </label>
          </div>

          <div className="space-y-2.5 border-t border-[#eef2ef] pt-5">
            <p className="text-xs font-bold uppercase tracking-wider text-[#66716b]">
              Preferences
            </p>
            <ToggleSwitch
              checked={darkMode}
              onChange={(v) => {
                setDarkMode(v);
                applyThemeMode(v ? 'dark' : 'light');
              }}
              label="Dark mode"
              description="Switch the background theme between crisp light mode and forest dark mode."
            />
            <ToggleSwitch
              checked={prefs.availableToPlay}
              onChange={(v) => setPrefs((p) => ({ ...p, availableToPlay: v }))}
              label="Available to play"
              description="Show an active indicator so nearby players can invite you to matches."
            />
            <ToggleSwitch
              checked={prefs.matchAlerts}
              onChange={(v) => setPrefs((p) => ({ ...p, matchAlerts: v }))}
              label="Open match alerts"
              description="Get notified when a community match opens for your preferred sport."
            />
            <ToggleSwitch
              checked={prefs.publicProfile}
              onChange={(v) => setPrefs((p) => ({ ...p, publicProfile: v }))}
              label="Public player profile"
              description="Allow other QuickCourt players to view your skill level and sport tags."
            />
          </div>

          {saved && (
            <p className="animate-pop-in text-xs font-bold text-[#18422f]">
              ✓ Profile and preferences saved for this session.
            </p>
          )}

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Button type="submit">Save profile</Button>
            {user ? (
              <Button variant="secondary" onClick={logout}>
                Sign out
              </Button>
            ) : (
              <Link to="/login">
                <Button variant="secondary">Sign in</Button>
              </Link>
            )}
          </div>
        </div>
      </form>
    </PageShell>
  );
}
