import {useState} from 'react';
import {Link,useNavigate} from 'react-router-dom';
import {useAuth} from '../../../hooks/useAuth.js';
import Input from '../../../components/common/Input.jsx';
import Button from '../../../components/common/Button.jsx';

export default function Register() {
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    role: 'USER',
  });
  const [error, setError] = useState('');
  const { register } = useAuth();
  const navigate = useNavigate();

  function change(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function submit(e) {
    e.preventDefault();
    setError('');
    try {
      await register(form);
      navigate('/login');
    } catch (err) {
      setError(err.message || 'Registration failed');
    }
  }

  return (
    <div className="rounded-2xl border bg-white p-7 shadow-sm">
      <h1 className="text-2xl font-bold">Create your account</h1>
      <p className="mt-1 text-sm text-slate-500">Join QuickCourt and find your game.</p>
      <form className="mt-6 space-y-4" onSubmit={submit}>
        <Input label="Full name" name="name" required value={form.name} onChange={change} />
        <Input label="Email" name="email" type="email" required value={form.email} onChange={change} />
        <Input label="Password" name="password" type="password" minLength="8" required value={form.password} onChange={change} />
        <label className="block text-sm font-medium">
          Account type
          <select name="role" value={form.role} onChange={change} className="mt-1 w-full rounded-xl border px-3 py-2.5">
            <option value="USER">Player</option>
            <option value="FACILITY_MANAGER">Facility Manager</option>
          </select>
        </label>
        {error && <p className="text-sm text-red-600">{error}</p>}
        <Button className="w-full">Create account</Button>
      </form>
      <p className="mt-4 text-sm text-slate-500">
        Already registered? <Link className="text-brand-600" to="/login">Sign in</Link>
      </p>
    </div>
  );
}