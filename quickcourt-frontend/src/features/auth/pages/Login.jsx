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
    <div className="rounded-[20px] border border-[#e4e9e6] bg-white p-8 shadow-sm">
      <div className="mb-6">
        <span className="inline-flex items-center rounded-full bg-[#eaf3ed] px-3 py-1 text-xs font-bold text-[#18422f]">
          Welcome back
        </span>
        <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-[#111814]">
          Sign in to QuickCourt
        </h1>
        <p className="mt-1.5 text-sm text-[#66716b]">
          One sign-in works for all roles — we automatically open your dashboard.
        </p>
        <div className="mt-3 grid grid-cols-3 gap-1.5 text-center text-[11px] font-semibold">
          <span className="rounded-lg border border-[#e4e9e6] bg-[#f7faf8] px-2 py-1.5 text-[#18422f]">
            Player
          </span>
          <span className="rounded-lg border border-[#e4e9e6] bg-[#f7faf8] px-2 py-1.5 text-[#18422f]">
            Facility Owner
          </span>
          <span className="rounded-lg border border-[#e4e9e6] bg-[#f7faf8] px-2 py-1.5 text-[#18422f]">
            Admin
          </span>
        </div>
      </div>

      <form className="space-y-4" onSubmit={submit}>
        <Input
          label="Email address"
          type="email"
          required
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@gmail.com"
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
          <div className="rounded-xl border border-rose-200 bg-[#fceeee] px-3.5 py-2.5 text-sm text-[#a33333]">
            {error}
          </div>
        )}

        <Button type="submit" className="w-full py-3" disabled={busy}>
          {busy ? 'Signing in...' : 'Sign in'}
        </Button>
      </form>

      <div className="mt-6 flex items-center justify-between border-t border-[#eef2ef] pt-5 text-sm">
        <Link className="font-medium text-[#66716b] hover:text-[#111814]" to="/forgot-password">
          Forgot password?
        </Link>
        <Link className="font-bold text-[#18422f] hover:underline" to="/register">
          Create account →
        </Link>
      </div>
    </div>
  );
}
