import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../../hooks/useAuth.js';
import { getHomePathForRole } from '../../../utils/constants.js';
import Input from '../../../components/common/Input.jsx';
import Button from '../../../components/common/Button.jsx';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  async function submit(e) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const user = await login({ email: email.trim(), password });
      const from = location.state?.from;
      navigate(from && from !== '/login' ? from : getHomePathForRole(user?.role), {
        replace: true,
      });
    } catch (err) {
      setError(err.message || 'Unable to sign in. Please check your credentials.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="rounded-3xl border border-slate-200/80 bg-white p-8 shadow-xl shadow-slate-900/5">
      <div className="mb-6">
        <span className="inline-flex items-center rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700">
          Welcome back
        </span>
        <h1 className="mt-3 text-2xl font-bold tracking-tight text-slate-900">
          Sign in to QuickCourt
        </h1>
        <p className="mt-1.5 text-sm text-slate-500">
          Book courts, manage your venues, or oversee the platform.
        </p>
      </div>

      <form className="space-y-4" onSubmit={submit}>
        <Input
          label="Email address"
          type="email"
          required
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
        />
        <Input
          label="Password"
          type="password"
          required
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Enter your password"
        />

        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
            {error}
          </div>
        )}

        <Button type="submit" className="w-full py-3" disabled={busy}>
          {busy ? 'Signing in...' : 'Sign in'}
        </Button>
      </form>

      <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-5 text-sm">
        <Link className="font-medium text-slate-500 hover:text-slate-900" to="/forgot-password">
          Forgot password?
        </Link>
        <Link className="font-semibold text-brand-600 hover:text-brand-700" to="/register">
          Create account →
        </Link>
      </div>
    </div>
  );
}
