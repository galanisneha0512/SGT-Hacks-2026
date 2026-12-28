import { useState } from 'react';
import { Link } from 'react-router-dom';
import Input from '../../../components/common/Input.jsx';
import Button from '../../../components/common/Button.jsx';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);

  function submit(e) {
    e.preventDefault();
    if (!email.trim()) return;
    setSent(true);
  }

  return (
    <div className="rounded-3xl border border-slate-200/80 bg-white p-8 shadow-xl shadow-slate-900/5">
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Reset password</h1>
        <p className="mt-1.5 text-sm text-slate-500">
          Enter your email to request password recovery instructions.
        </p>
      </div>

      {sent ? (
        <div className="space-y-4">
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
            Password reset email delivery isn&apos;t connected on the backend yet. Please contact a QuickCourt administrator to reset access for{' '}
            <span className="font-semibold">{email}</span>.
          </div>
          <Link to="/login" className="block">
            <Button variant="secondary" className="w-full">
              Back to Sign in
            </Button>
          </Link>
        </div>
      ) : (
        <form className="space-y-4" onSubmit={submit}>
          <Input
            label="Email address"
            type="email"
            required
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <Button type="submit" className="w-full py-3">
            Request reset
          </Button>
        </form>
      )}

      <p className="mt-6 border-t border-slate-100 pt-5 text-center text-sm text-slate-500">
        Remembered it?{' '}
        <Link className="font-semibold text-brand-600 hover:text-brand-700" to="/login">
          Sign in
        </Link>
      </p>
    </div>
  );
}
