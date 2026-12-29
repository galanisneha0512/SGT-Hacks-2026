import { useState } from 'react';
import PageShell from '../../../components/common/PageShell.jsx';
import Badge from '../../../components/common/Badge.jsx';
import Button from '../../../components/common/Button.jsx';
import Input from '../../../components/common/Input.jsx';
import { useAuth } from '../../../hooks/useAuth.js';
import { userService } from '../../user/userService.js';
import { ROLE_LABEL } from '../../../utils/constants.js';

export default function ManagerProfile() {
  const { user, setUser } = useAuth();
  const [form, setForm] = useState({
    fullName: user?.fullName || '',
    email: user?.email || '',
    phone: user?.phone || '',
  });
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState('');
  const [error, setError] = useState('');

  const initials = (form.fullName || form.email || 'O')
    .split(/\s+/)
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  async function save(e) {
    e.preventDefault();
    setSaving(true);
    setSaved('');
    setError('');
    try {
      const updated = await userService.updateProfile({
        fullName: form.fullName.trim(),
        email: form.email.trim(),
        phone: form.phone.trim() || null,
      });
      setUser?.((prev) => ({
        ...prev,
        fullName: updated.fullName,
        email: updated.email,
        phone: updated.phone,
      }));
      setSaved('Profile updated successfully.');
      setTimeout(() => setSaved(''), 3000);
    } catch (err) {
      setError(err.message || 'Could not update profile');
    } finally {
      setSaving(false);
    }
  }

  return (
    <PageShell wide title="Owner profile" subtitle="Update your account name, email, and contact phone.">
      <form onSubmit={save} className="surface-card max-w-3xl space-y-6 p-6">
        <div className="flex items-center gap-4 border-b border-[#eef2ef] pb-6">
          <div className="grid h-16 w-16 place-items-center rounded-full bg-[#eaf3ed] text-xl font-bold text-[#18422f]">
            {initials}
          </div>
          <div>
            <h2 className="text-xl font-bold text-[#111814]">{form.fullName || 'Facility Owner'}</h2>
            <p className="text-sm text-[#66716b]">{form.email}</p>
            <div className="mt-2">
              <Badge tone="sage" dot>{ROLE_LABEL[user?.role] || user?.role}</Badge>
            </div>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Full name"
            required
            value={form.fullName}
            onChange={(e) => setForm({ ...form, fullName: e.target.value })}
          />
          <Input
            label="Email"
            type="email"
            required
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
          />
          <Input
            label="Contact phone"
            placeholder="10-digit mobile number"
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
          />
          <div className="rounded-xl bg-[#f7faf8] p-4">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#66716b]">User ID</p>
            <p className="mt-1 font-mono text-sm font-bold text-[#111814]">#{user?.userId}</p>
          </div>
        </div>

        {error && <p className="rounded-xl border border-rose-200 bg-[#fceeee] px-3.5 py-2.5 text-sm text-[#a33333]">{error}</p>}
        {saved && <p className="text-xs font-bold text-[#18422f]">✓ {saved}</p>}

        <Button type="submit" disabled={saving}>
          {saving ? 'Saving...' : 'Save changes'}
        </Button>
      </form>
    </PageShell>
  );
}
