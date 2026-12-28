import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../../hooks/useAuth.js';
import Input from '../../../components/common/Input.jsx';
import Button from '../../../components/common/Button.jsx';

export default function Register() {
  const { register } = useAuth();
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    password: '',
    role: 'PLAYER',
  });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  function change(e) {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  }

  async function submit(e) {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);
    try {
      await register({
        fullName: form.fullName.trim(),
        email: form.email.trim(),
        password: form.password,
        phone: form.phone.trim() || null,
        role: form.role,
      });
      setSuccess('Account created! Redirecting to sign in...');
      setTimeout(() => navigate('/login'), 900);
    } catch (err) {
      setError(err.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="rounded-3xl border border-slate-200/80 bg-white p-8 shadow-xl shadow-slate-900/5">
      <div className="mb-6">
        <span className="inline-flex items-center rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700">
          Get started
        </span>
        <h1 className="mt-3 text-2xl font-bold tracking-tight text-slate-900">
          Create your account
        </h1>
        <p className="mt-1.5 text-sm text-slate-500">
          Join QuickCourt as a player or list your sports facility.
        </p>
      </div>

      <form className="space-y-4" onSubmit={submit}>
        <Input
          label="Full name"
          name="fullName"
          required
          maxLength={100}
          placeholder="Arjun Mehta"
          value={form.fullName}
          onChange={change}
        />
        <Input
          label="Email address"
          name="email"
          type="email"
          required
          maxLength={150}
          placeholder="arjun@example.com"
          value={form.email}
          onChange={change}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Phone (optional)"
            name="phone"
            type="tel"
            maxLength={20}
            placeholder="+91 98765 43210"
            value={form.phone}
            onChange={change}
          />
          <label className="block space-y-1.5">
            <span className="text-sm font-medium text-slate-700">Account type</span>
            <select
              name="role"
              value={form.role}
              onChange={change}
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
            >
              <option value="PLAYER">Player</option>
              <option value="OWNER">Facility Owner</option>
            </select>
          </label>
        </div>
        <Input
          label="Password"
          name="password"
          type="password"
          minLength={8}
          maxLength={72}
          required
          placeholder="At least 8 characters"
          value={form.password}
          onChange={change}
        />

        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
            {error}
          </div>
        )}
        {success && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-700">
            {success}
          </div>
        )}

        <Button type="submit" className="w-full py-3" disabled={loading}>
          {loading ? 'Creating account...' : 'Create account'}
        </Button>
      </form>

      <p className="mt-6 border-t border-slate-100 pt-5 text-center text-sm text-slate-500">
        Already registered?{' '}
        <Link className="font-semibold text-brand-600 hover:text-brand-700" to="/login">
          Sign in
        </Link>
      </p>
    </div>
  );
}
