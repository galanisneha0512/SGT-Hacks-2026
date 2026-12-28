import { useState } from "react";
import { Link } from "react-router-dom";
import Input from "../../../components/common/Input.jsx";
import Button from "../../../components/common/Button.jsx";
import { authService } from "../authService.js";
export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  async function submit(e) {
    e.preventDefault();
    try {
      await authService.forgotPassword(email);
      setMessage("If the email exists, reset instructions have been sent.");
    } catch (err) {
      setMessage(err.message || "Request could not be completed");
    }
  }
  return (
    <div className="rounded-2xl border bg-white p-7 shadow-sm">
      <h1 className="text-2xl font-bold">Reset password</h1>
      <p className="mt-1 text-sm text-slate-500">
        Enter your registered email address.
      </p>
      <form className="mt-6 space-y-4" onSubmit={submit}>
        <Input
          label="Email"
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <Button className="w-full">Send reset link</Button>
      </form>
      {message && <p className="mt-4 text-sm text-slate-600">{message}</p>}
      <Link className="mt-4 inline-block text-sm text-brand-600" to="/login">
        Back to sign in
      </Link>
    </div>
  );
}
