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
    <div className="rounded-[20px] border border-[#e4e9e6] bg-white p-8 shadow-sm">
      <div className="mb-6">
        <span className="inline-flex items-center rounded-full bg-[#eaf3ed] px-3 py-1 text-xs font-bold text-[#18422f]">
          Get started
        </span>
        <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-[#111814]">
          Create your account
        </h1>
        <p className="mt-1.5 text-sm text-[#66716b]">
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
          placeholder="arjun@gmail.com"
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
            <span className="block text-xs font-bold text-[#111814]">Account type</span>
            <select
              name="role"
              value={form.role}
              onChange={change}
              className="w-full rounded-xl border border-[#e4e9e6] bg-white px-3.5 py-2.5 text-sm outline-none transition focus:border-[#18422f] focus:ring-2 focus:ring-[#e5f0ea]"
            >
              <option value="PLAYER">Player — Book &amp; join matches</option>
              <option value="OWNER">Facility Owner — List &amp; manage venues</option>
            </select>
          </label>
        </div>
        <p className="text-[11px] text-[#66716b]">
          Choose <strong>Player</strong> to book courts and find teammates, or{' '}
          <strong>Facility Owner</strong> to list and manage your sports venues.
        </p>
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
          <div className="rounded-xl border border-rose-200 bg-[#fceeee] px-3.5 py-2.5 text-sm text-[#a33333]">
            {error}
          </div>
        )}
        {success && (
          <div className="rounded-xl border border-[#cde2d6] bg-[#eaf3ed] px-3.5 py-2.5 text-sm font-semibold text-[#18422f]">
            {success}
          </div>
        )}

        <Button type="submit" className="w-full py-3" disabled={loading}>
          {loading ? 'Creating account...' : 'Create account'}
        </Button>
      </form>

      <p className="mt-6 border-t border-[#eef2ef] pt-5 text-center text-sm text-[#66716b]">
        Already registered?{' '}
        <Link className="font-bold text-[#18422f] hover:underline" to="/login">
          Sign in
        </Link>
      </p>
    </div>
  );
}
