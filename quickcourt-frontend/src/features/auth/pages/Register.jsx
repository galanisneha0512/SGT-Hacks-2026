import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Input from '../../../components/common/Input.jsx';
import Button from '../../../components/common/Button.jsx';

const BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api';

export default function Register() {
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    password: '',
    role: 'PLAYER',
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  function change(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function submit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const response = await fetch(`${BASE_URL}/auth/register`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          fullName: form.fullName.trim(),
          email: form.email.trim(),
          password: form.password,
          phone: form.phone.trim() || null,
          role: form.role, // Note: backend currently ignores role and defaults to PLAYER
        }),
      });

      const data = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(data?.message || `Registration failed (${response.status})`);
      }

      navigate('/login');
    } catch (err) {
      setError(err.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-7 shadow-sm">
      <h1 className="text-2xl font-bold">Create your account</h1>
      <p className="mt-1 text-sm text-slate-500">Join QuickCourt and find your game.</p>
      <form className="mt-6 space-y-4" onSubmit={submit}>
        <Input
          label="Full name"
          name="fullName"
          required
          maxLength={100}
          value={form.fullName}
          onChange={change}
        />
        <Input
          label="Email"
          name="email"
          type="email"
          required
          maxLength={150}
          value={form.email}
          onChange={change}
        />
        <Input
          label="Phone"
          name="phone"
          type="tel"
          maxLength={20}
          value={form.phone}
          onChange={change}
        />
        <Input
          label="Password"
          name="password"
          type="password"
          minLength={8}
          maxLength={72}
          required
          value={form.password}
          onChange={change}
        />
        <label className="block space-y-1.5 text-sm font-medium text-slate-700">
          <span>Account type</span>
          <select
            name="role"
            value={form.role}
            onChange={change}
            className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
          >
            <option value="PLAYER">Player</option>
            <option value="OWNER">Facility Owner</option>
          </select>
        </label>
        {error && <p className="text-sm text-red-600">{error}</p>}
        <Button type="submit" className="w-full" disabled={loading}>
          {loading ? 'Creating account...' : 'Create account'}
        </Button>
      </form>
      <p className="mt-4 text-sm text-slate-500">
        Already registered?{' '}
        <Link className="font-medium text-brand-600 hover:underline" to="/login">
          Sign in
        </Link>
      </p>
    </div>
  );
}