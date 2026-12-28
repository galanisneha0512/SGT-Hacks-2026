<<<<<<< HEAD
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../../hooks/useAuth.js";
import Input from "../../../components/common/Input.jsx";
import Button from "../../../components/common/Button.jsx";
export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();
  async function submit(e) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      await login({ email, password });
      navigate("/redirect");
    } catch (err) {
      setError(err.message || "Unable to sign in");
=======
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../../hooks/useAuth.js';
import Input from '../../../components/common/Input.jsx';
import Button from '../../../components/common/Button.jsx';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  async function submit(e) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await login({ email, password });
      navigate('/redirect');
    } catch (err) {
      setError(err.message || 'Unable to sign in');
>>>>>>> e06304d357e9f08667b83556e9795a9075a7530b
    } finally {
      setBusy(false);
    }
  }
<<<<<<< HEAD
  return (
    <div className="rounded-2xl border bg-white p-7 shadow-sm">
      <h1 className="text-2xl font-bold">Welcome back</h1>
      <p className="mt-1 text-sm text-slate-500">
        Sign in to book your next game.
      </p>
=======

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-7 shadow-sm">
      <h1 className="text-2xl font-bold">Welcome back</h1>
      <p className="mt-1 text-sm text-slate-500">Sign in to book your next game.</p>
>>>>>>> e06304d357e9f08667b83556e9795a9075a7530b
      <form className="mt-6 space-y-4" onSubmit={submit}>
        <Input
          label="Email"
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
        />
        <Input
          label="Password"
          type="password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Enter password"
        />
        {error && <p className="text-sm text-red-600">{error}</p>}
<<<<<<< HEAD
        <Button className="w-full" disabled={busy}>
          {busy ? "Signing in..." : "Sign in"}
        </Button>
      </form>
      <div className="mt-4 flex justify-between text-sm">
        <Link className="text-brand-600" to="/forgot-password">
          Forgot password?
        </Link>
        <Link className="text-brand-600" to="/register">
=======
        <Button type="submit" className="w-full" disabled={busy}>
          {busy ? 'Signing in...' : 'Sign in'}
        </Button>
      </form>
      <div className="mt-4 flex justify-between text-sm">
        <Link className="font-medium text-brand-600 hover:underline" to="/forgot-password">
          Forgot password?
        </Link>
        <Link className="font-medium text-brand-600 hover:underline" to="/register">
>>>>>>> e06304d357e9f08667b83556e9795a9075a7530b
          Create account
        </Link>
      </div>
    </div>
  );
}
