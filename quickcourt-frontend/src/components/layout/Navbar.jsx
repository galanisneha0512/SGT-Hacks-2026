import { useEffect, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth.js';
import { notificationService } from '../../services/notificationService.js';
import { ROLE_LABEL, getHomePathForRole } from '../../utils/constants.js';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [unread, setUnread] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);

  const role = String(user?.role || '').toUpperCase();

  useEffect(() => {
    if (!user) {
      setUnread(0);
      return;
    }
    let active = true;
    notificationService
      .unreadCount()
      .then((res) => {
        if (active) setUnread(res?.unreadCount || 0);
      })
      .catch(() => {
        if (active) setUnread(0);
      });
    return () => {
      active = false;
    };
  }, [user]);

  const navItems = [
    ['Explore', '/user/explore'],
    ...(user ? [['My Bookings', '/user/bookings']] : []),
    ...(role === 'PLAYER' ? [['Dashboard', '/user']] : []),
    ...(role === 'OWNER' || role === 'ADMIN' ? [['Owner Hub', '/manager']] : []),
    ...(role === 'ADMIN' ? [['Admin', '/admin']] : []),
  ];

  async function handleLogout() {
    await logout();
    navigate('/login');
  }

  const initials = (user?.fullName || user?.email || 'U')
    .split(/\s+/)
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-6">
          <Link to={user ? getHomePathForRole(role) : '/user/explore'} className="flex items-center gap-2 shrink-0">
            <span className="grid h-8 w-8 place-items-center rounded-xl bg-brand-600 text-sm font-black text-white shadow-sm shadow-brand-600/25">
              Q
            </span>
            <span className="text-lg font-black tracking-tight text-slate-900">
              QuickCourt<span className="text-brand-600">.</span>
            </span>
          </Link>

          <nav className="hidden items-center gap-1 md:flex">
            {navItems.map(([label, to]) => (
              <NavLink
                key={to}
                to={to}
                end={to === '/user' || to === '/admin' || to === '/manager'}
                className={({ isActive }) =>
                  `rounded-lg px-3 py-1.5 text-sm font-medium transition ${
                    isActive
                      ? 'bg-brand-50 text-brand-700'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`
                }
              >
                {label}
              </NavLink>
            ))}
          </nav>
        </div>

        <div className="flex items-center gap-2.5">
          {user ? (
            <>
              <Link
                to="/user/notifications"
                className="relative grid h-9 w-9 place-items-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 hover:text-slate-900"
                title="Notifications"
              >
                <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M15 17h5l-1.4-1.4A2 2 0 0118 14.2V11a6 6 0 10-12 0v3.2c0 .5-.2 1-.6 1.4L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"
                  />
                </svg>
                {unread > 0 && (
                  <span className="absolute -right-1 -top-1 grid h-4 min-w-4 place-items-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">
                    {unread > 9 ? '9+' : unread}
                  </span>
                )}
              </Link>

              <Link
                to={role === 'OWNER' ? '/manager/profile' : '/user/profile'}
                className="hidden items-center gap-2.5 rounded-xl border border-slate-200 bg-white py-1 pl-1.5 pr-3 transition hover:bg-slate-50 sm:flex"
              >
                <span className="grid h-7 w-7 place-items-center rounded-lg bg-slate-900 text-xs font-bold text-white">
                  {initials}
                </span>
                <div className="leading-tight">
                  <p className="max-w-[130px] truncate text-xs font-semibold text-slate-900">
                    {user.fullName || user.email}
                  </p>
                  <p className="text-[10px] font-medium text-slate-500">
                    {ROLE_LABEL[role] || role}
                  </p>
                </div>
              </Link>

              <button
                type="button"
                onClick={handleLogout}
                className="hidden cursor-pointer rounded-xl px-3 py-2 text-xs font-semibold text-slate-500 transition hover:bg-rose-50 hover:text-rose-600 sm:inline-flex"
              >
                Sign out
              </button>
            </>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                to="/register"
                className="hidden rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 sm:inline-flex"
              >
                Register
              </Link>
              <Link
                to="/login"
                className="rounded-xl bg-brand-600 px-4 py-2 text-sm font-semibold text-white shadow-sm shadow-brand-600/20 transition hover:bg-brand-700"
              >
                Sign in
              </Link>
            </div>
          )}

          <button
            type="button"
            className="grid h-9 w-9 cursor-pointer place-items-center rounded-xl border border-slate-200 text-slate-600 md:hidden"
            onClick={() => setMenuOpen((o) => !o)}
            aria-label="Toggle menu"
          >
            <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path strokeLinecap="round" strokeLinejoin="round" d={menuOpen ? 'M6 18L18 6M6 6l12 12' : 'M4 7h16M4 12h16M4 17h16'} />
            </svg>
          </button>
        </div>
      </div>

      {menuOpen && (
        <div className="border-t border-slate-200 bg-white px-4 py-3 md:hidden">
          <div className="flex flex-col gap-1">
            {navItems.map(([label, to]) => (
              <NavLink
                key={to}
                to={to}
                onClick={() => setMenuOpen(false)}
                className={({ isActive }) =>
                  `rounded-xl px-3 py-2 text-sm font-medium ${
                    isActive ? 'bg-brand-50 text-brand-700' : 'text-slate-600 hover:bg-slate-50'
                  }`
                }
              >
                {label}
              </NavLink>
            ))}
            {user && (
              <>
                <NavLink
                  to={role === 'OWNER' ? '/manager/profile' : '/user/profile'}
                  onClick={() => setMenuOpen(false)}
                  className="rounded-xl px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
                >
                  Profile
                </NavLink>
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    handleLogout();
                  }}
                  className="cursor-pointer rounded-xl px-3 py-2 text-left text-sm font-semibold text-rose-600 hover:bg-rose-50"
                >
                  Sign out
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
