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
    <div className="rounded-[20px] border border-[#e4e9e6] bg-white p-8 shadow-sm">
      <div className="mb-6">
        <h1 className="text-2xl font-extrabold tracking-tight text-[#111814]">Reset password</h1>
        <p className="mt-1.5 text-sm text-[#66716b]">
          Enter your email to request password recovery instructions.
        </p>
      </div>

      {sent ? (
        <div className="space-y-4">
          <div className="rounded-xl border border-[#ecd8b0] bg-[#fcf4e6] p-4 text-sm text-[#8a5a10]">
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

      <p className="mt-6 border-t border-[#eef2ef] pt-5 text-center text-sm text-[#66716b]">
        Remembered it?{' '}
        <Link className="font-bold text-[#18422f] hover:underline" to="/login">
          Sign in
        </Link>
      </p>
    </div>
  );
}
