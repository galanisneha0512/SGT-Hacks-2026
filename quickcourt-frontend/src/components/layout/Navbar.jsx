import { Link, NavLink } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth.js';

export default function Navbar() {
  const { user, logout } = useAuth();
  const nav = [
    ['Explore', '/user/explore'],
    ['My bookings', '/user/bookings'],
    ['Find players', '/user/players'],
    ['Matches', '/user/matches'],
    // TODO: Scope these links by role once backend login/RBAC is implemented
    ['Manager', '/manager/facilities'],
    ['Admin', '/admin/approvals'],
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
        <Link to="/" className="text-xl font-black tracking-tight text-brand-600">
          QuickCourt<span className="text-slate-900">.</span>
        </Link>
        <nav className="hidden gap-5 md:flex">
          {nav.map(([label, to]) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `text-sm font-medium ${isActive ? 'text-brand-600' : 'text-slate-600 hover:text-slate-900'}`
              }
            >
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="flex items-center gap-3">
          {user ? (
            <>
              <Link className="text-sm font-semibold" to="/user/profile">
                {user.fullName || user.name || 'My profile'}
              </Link>
              <button onClick={logout} className="cursor-pointer text-sm text-slate-500">
                Sign out
              </button>
            </>
          ) : (
            <Link
              to="/login"
              className="rounded-xl bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700"
            >
              Sign in
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
