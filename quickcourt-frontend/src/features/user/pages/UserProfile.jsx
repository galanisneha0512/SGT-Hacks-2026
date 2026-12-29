import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import PageShell from '../../../components/common/PageShell.jsx';
import Input from '../../../components/common/Input.jsx';
import Button from '../../../components/common/Button.jsx';
import ToggleSwitch from '../../../components/common/ToggleSwitch.jsx';
import Loader from '../../../components/common/Loader.jsx';
import { useAuth } from '../../../hooks/useAuth.js';
import { userService } from '../userService.js';
import { applyThemeMode, getThemeMode } from '../../../utils/clientStore.js';

export default function UserProfile() {
  const { user, setUser, logout } = useAuth();
  const [darkMode, setDarkMode] = useState(() => getThemeMode() === 'dark');
  const [form, setForm] = useState({
    fullName: user?.fullName || '',
    email: user?.email || '',
    phone: user?.phone || '',
    skillLevel: user?.skillLevel || 'INTERMEDIATE',
  });
  const [prefs, setPrefs] = useState({
    availableToPlay: true,
    matchAlerts: true,
    publicProfile: true,
  });
  const [loading, setLoading] = useState(Boolean(user));
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }
    let active = true;
    userService
      .profile()
      .then((profile) => {
        if (!active || !profile) return;
        setForm({
          fullName: profile.fullName || '',
          email: profile.email || '',
          phone: profile.phone || '',
          skillLevel: profile.skillLevel || 'INTERMEDIATE',
        });
      })
      .catch(() => {
        // Keep auth context values if offline
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [user]);

  async function save(e) {
    e.preventDefault();
    setError('');
    setSaved('');

    if (!user) {
      setSaved('Preferences saved for this session. Sign in to sync to the backend.');
      setTimeout(() => setSaved(''), 3000);
      return;
    }

    setSaving(true);
    try {
      const updated = await userService.updateProfile({
        fullName: form.fullName.trim(),
        email: form.email.trim(),
        phone: form.phone.trim() || null,
        skillLevel: form.skillLevel || null,
      });
      setUser?.((prev) => ({
        ...prev,
        fullName: updated.fullName,
        email: updated.email,
        phone: updated.phone,
        skillLevel: updated.skillLevel,
      }));
      setSaved('Profile saved to database.');
      setTimeout(() => setSaved(''), 3000);
    } catch (err) {
      setError(err.message || 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <Loader label="Loading your profile..." />;

  return (
    <PageShell
      wide
      title="Your profile"
      subtitle="Manage your personal details, playing skill, and preferences."
    >
      <form onSubmit={save} className="animate-fade-up max-w-5xl space-y-6">
        <div className="surface-card space-y-5 p-6">
          <div className="grid gap-5 sm:grid-cols-2">
            <Input
              label="Full name"
              required
              value={form.fullName}
              onChange={(e) => setForm({ ...form, fullName: e.target.value })}
            />
            <Input
              label="Contact phone"
              placeholder="+91 98201 12345"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
            />
            <Input
              label="Email"
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
            <label className="block space-y-1.5">
              <span className="block text-xs font-bold text-[#111814]">Skill level</span>
              <select
                value={form.skillLevel}
                onChange={(e) => setForm({ ...form, skillLevel: e.target.value })}
                className="w-full rounded-xl border border-[#e4e9e6] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#18422f]"
              >
                <option value="BEGINNER">Beginner</option>
                <option value="INTERMEDIATE">Intermediate</option>
                <option value="ADVANCED">Advanced</option>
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

          {error && (
            <div className="rounded-xl border border-rose-200 bg-[#fceeee] px-3.5 py-2.5 text-sm text-[#a33333]">
              {error}
            </div>
          )}
          {saved && (
            <p className="animate-pop-in text-xs font-bold text-[#18422f]">✓ {saved}</p>
          )}

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Button type="submit" disabled={saving}>
              {saving ? 'Saving...' : 'Save profile'}
            </Button>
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
