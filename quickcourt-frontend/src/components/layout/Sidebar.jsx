import { useEffect, useRef, useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth.js';
import Modal from '../common/Modal.jsx';
import BrandLogo from '../common/BrandLogo.jsx';
import {
  IconGrid,
  IconChevronDown,
} from '../common/Icons.jsx';

const WIDTH_KEY = 'qc_sidebar_width';
const MIN_WIDTH = 72;
const COLLAPSE_THRESHOLD = 132;
const DEFAULT_WIDTH = 248;
const MAX_WIDTH = 320;

export default function Sidebar({
  section = 'user',
  items = [],
  unreadCount = 0,
  mobileOpen = false,
  onCloseMobile = () => {},
}) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [switcherOpen, setSwitcherOpen] = useState(false);

  async function handleLogout() {
    setSwitcherOpen(false);
    onCloseMobile();
    await logout();
    navigate('/login');
  }

  const [sidebarWidth, setSidebarWidth] = useState(() => {
    try {
      const saved = Number(localStorage.getItem(WIDTH_KEY));
      if (saved >= MIN_WIDTH && saved <= MAX_WIDTH) return saved;
    } catch {
      // ignore
    }
    return DEFAULT_WIDTH;
  });
  const [dragging, setDragging] = useState(false);
  const dragStartRef = useRef({ x: 0, width: DEFAULT_WIDTH });

  const collapsed = sidebarWidth <= COLLAPSE_THRESHOLD;

  // Save width cleanly
  useEffect(() => {
    if (dragging) return;
    try {
      localStorage.setItem(WIDTH_KEY, String(sidebarWidth));
    } catch {
      // ignore
    }
  }, [sidebarWidth, dragging]);

  // Drag vertical border line to slide/resize sidebar smoothly
  useEffect(() => {
    if (!dragging) return;
    const onMove = (e) => {
      const delta = e.clientX - dragStartRef.current.x;
      const raw = dragStartRef.current.width + delta;
      const clamped = Math.max(MIN_WIDTH, Math.min(MAX_WIDTH, raw));
      setSidebarWidth(clamped);
    };
    const onUp = () => {
      setDragging(false);
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
      // Snap neatly to icon rail if dragged narrow
      setSidebarWidth((w) => (w <= COLLAPSE_THRESHOLD ? MIN_WIDTH : Math.max(196, w)));
    };
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
    };
  }, [dragging]);

  function startDrag(e) {
    e.preventDefault();
    dragStartRef.current = { x: e.clientX, width: sidebarWidth };
    setDragging(true);
  }

  function toggleCollapse() {
    setSidebarWidth((w) => (w <= COLLAPSE_THRESHOLD ? DEFAULT_WIDTH : MIN_WIDTH));
  }

  // Auto-close mobile drawer on route change
  useEffect(() => {
    onCloseMobile();
  }, [location.pathname, onCloseMobile]);

  // Close drawer on Escape
  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (e) => {
      if (e.key === 'Escape') onCloseMobile();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mobileOpen, onCloseMobile]);

  const role = String(user?.role || '').toUpperCase();
  const workspaceLabel =
    section === 'admin'
      ? 'Admin workspace'
      : section === 'manager'
        ? 'Facility owner'
        : 'Player workspace';

  const brandTarget =
    section === 'admin' ? '/admin' : section === 'manager' ? '/manager' : '/user';

  function goToWorkspace(path) {
    setSwitcherOpen(false);
    onCloseMobile();
    navigate(path);
  }

  const mobileBottomItems =
    section === 'user'
      ? items.filter((i) =>
          ['/user', '/user/explore', '/user/bookings', '/user/community', '/user/notifications'].includes(i.to)
        )
      : items.slice(0, 5);

  return (
    <>
      {/* Desktop Sliding / Resizable Sidebar */}
      <aside
        style={{ width: `${sidebarWidth}px` }}
        className={`relative z-30 hidden shrink-0 border-r border-[#e1e7e3] bg-white lg:flex lg:flex-col ${
          dragging ? '' : 'transition-[width] duration-250 ease-[cubic-bezier(0.22,1,0.36,1)]'
        }`}
      >
        {/* Full-height draggable vertical divider line (sits cleanly above Navbar z-index) */}
        <div
          role="separator"
          aria-orientation="vertical"
          aria-label="Drag to resize navigation menu"
          title="Drag to resize · Double-click to collapse/expand"
          onPointerDown={startDrag}
          onDoubleClick={toggleCollapse}
          className="group absolute -right-[5px] inset-y-0 z-40 flex w-[10px] cursor-col-resize items-center justify-center"
        >
          <span
            className={`h-full w-[2px] transition-colors ${
              dragging ? 'bg-[#18422f]' : 'bg-transparent group-hover:bg-[#18422f]/45'
            }`}
          />
          <span
            className={`pointer-events-none absolute top-1/2 -translate-y-1/2 h-10 w-1 rounded-full transition-opacity ${
              dragging
                ? 'bg-[#18422f] opacity-100'
                : 'bg-[#9dc5ae] opacity-0 group-hover:opacity-100'
            }`}
          />
        </div>

        <div className="sticky top-0 flex h-screen flex-col justify-between overflow-hidden p-3">
          <div className="space-y-5">
            {/* Brand + Unclipped Collapse Toggle */}
            {collapsed ? (
              <div className="flex flex-col items-center gap-2 pt-2">
                <NavLink
                  to={brandTarget}
                  title="QuickCourt"
                  className="grid h-10 w-10 place-items-center rounded-xl bg-[#18422f] text-sm font-bold text-white shadow-xs transition hover:scale-105"
                >
                  Q
                </NavLink>
                <button
                  type="button"
                  onClick={toggleCollapse}
                  title="Expand menu"
                  aria-label="Expand menu"
                  className="grid h-8 w-8 cursor-pointer place-items-center rounded-lg border border-[#e1e7e3] bg-[#f7faf8] text-[#18422f] transition hover:bg-[#eaf3ed] active:scale-95"
                >
                  <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M9 6l6 6-6 6" />
                  </svg>
                </button>
              </div>
            ) : (
              <div className="flex items-center justify-between gap-2 px-1.5 pt-2">
                <div className="min-w-0 truncate">
                  <BrandLogo to={brandTarget} />
                </div>
                <button
                  type="button"
                  onClick={toggleCollapse}
                  title="Collapse menu"
                  aria-label="Collapse menu"
                  className="grid h-8 w-8 shrink-0 cursor-pointer place-items-center rounded-lg border border-[#e1e7e3] bg-[#f7faf8] text-[#18422f] transition hover:bg-[#eaf3ed] active:scale-95"
                >
                  <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M15 6l-6 6 6 6" />
                  </svg>
                </button>
              </div>
            )}

            {/* Navigation */}
            <div>
              {!collapsed && (
                <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-[0.1em] text-[#6d7872]">
                  {section === 'admin' ? 'Admin' : section === 'manager' ? 'Owner' : 'Workspace'}
                </p>
              )}
              <nav className="space-y-1">
                {items.map(({ label, to, icon: Icon, end, showDot }) => (
                  <NavLink
                    key={to}
                    to={to}
                    end={end}
                    title={collapsed ? label : undefined}
                    className={({ isActive }) =>
                      `group flex items-center rounded-xl py-2.5 text-[14px] transition-colors duration-150 ${
                        collapsed ? 'justify-center px-2' : 'justify-between gap-2.5 px-3'
                      } ${
                        isActive
                          ? 'bg-[#eaf3ed] font-semibold text-[#18422f] ring-1 ring-inset ring-[#18422f]/35'
                          : 'font-medium text-[#4a5650] hover:bg-[#f4f7f5] hover:text-[#111814]'
                      }`
                    }
                  >
                    <span className={`relative flex items-center ${collapsed ? 'justify-center' : 'min-w-0 gap-3'}`}>
                      <Icon className="h-[18px] w-[18px] shrink-0" />
                      {!collapsed && <span className="truncate">{label}</span>}
                      {collapsed && showDot && unreadCount > 0 && (
                        <span className="animate-pulse-soft absolute -right-1 -top-1 h-2 w-2 rounded-full bg-[#18422f] ring-2 ring-white" />
                      )}
                    </span>
                    {!collapsed && showDot && unreadCount > 0 && (
                      <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#18422f] px-1.5 text-[10px] font-bold text-white">
                        {unreadCount > 9 ? '9+' : unreadCount}
                      </span>
                    )}
                  </NavLink>
                ))}
              </nav>
            </div>
          </div>

          {/* Bottom Account + Workspace Switcher */}
          <div className="space-y-2 pt-4">
            {!collapsed && (
              <div className="rounded-2xl border border-[#e1e7e3] bg-[#fafbfa] p-3">
                {user ? (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-xs font-bold text-[#111814]">{user.fullName}</p>
                        <p className="text-[10px] font-semibold uppercase tracking-wider text-[#18422f]">
                          {role === 'OWNER' ? 'Facility Owner' : role === 'ADMIN' ? 'Admin' : 'Player'}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={handleLogout}
                        className="shrink-0 cursor-pointer rounded-lg border border-rose-200 bg-white px-2.5 py-1 text-[11px] font-bold text-[#a33333] transition hover:bg-rose-50"
                      >
                        Sign out
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <p className="text-[11px] font-medium text-[#5c6862]">
                      Browsing as Guest
                    </p>
                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        onClick={() => navigate('/login')}
                        className="cursor-pointer rounded-lg bg-[#18422f] px-2 py-1.5 text-[11px] font-bold text-white transition hover:bg-[#123324]"
                      >
                        Sign in
                      </button>
                      <button
                        type="button"
                        onClick={() => navigate('/register')}
                        className="cursor-pointer rounded-lg border border-[#e1e7e3] bg-white px-2 py-1.5 text-[11px] font-bold text-[#18422f] transition hover:bg-[#eaf3ed]"
                      >
                        Sign up
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            <button
              type="button"
              onClick={() => setSwitcherOpen(true)}
              title={collapsed ? `${workspaceLabel} · Switch` : undefined}
              className={`w-full cursor-pointer rounded-2xl border border-[#e1e7e3] bg-[#f8faf8] text-left transition hover:border-[#cde2d6] hover:bg-[#f2f7f4] ${
                collapsed ? 'grid place-items-center p-2.5' : 'p-3.5'
              }`}
            >
              {collapsed ? (
                <IconGrid className="h-5 w-5 text-[#18422f]" />
              ) : (
                <>
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#18422f]">
                    <IconGrid className="h-4 w-4 shrink-0" />
                    <span className="truncate">{workspaceLabel}</span>
                  </div>
                  <div className="mt-1 flex items-center gap-1 text-xs text-[#5c6862]">
                    <span className="truncate">Switch workspace</span>
                    <IconChevronDown className="h-3.5 w-3.5 shrink-0" />
                  </div>
                </>
              )}
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile / Tablet Slide-Over Drawer Backdrop */}
      <div
        onClick={onCloseMobile}
        aria-hidden={!mobileOpen}
        className={`fixed inset-0 z-40 bg-black/50 backdrop-blur-[2px] transition-opacity duration-300 lg:hidden ${
          mobileOpen ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0'
        }`}
      />

      {/* Mobile / Tablet Sliding Drawer Panel */}
      <aside
        aria-label="Mobile navigation menu"
        className={`fixed inset-y-0 left-0 z-50 flex w-[280px] max-w-[82vw] flex-col justify-between border-r border-[#e1e7e3] bg-white p-4 shadow-2xl transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] lg:hidden ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="space-y-5 overflow-y-auto">
          <div className="flex items-center justify-between px-1 pt-1">
            <BrandLogo to={brandTarget} size="sm" />
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Close menu"
              className="grid h-9 w-9 cursor-pointer place-items-center rounded-xl border border-[#e1e7e3] bg-[#f7faf8] text-sm font-bold text-[#18422f] transition hover:bg-[#eaf3ed]"
            >
              ✕
            </button>
          </div>

          <nav className="space-y-1">
            <p className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#6d7872]">
              {workspaceLabel}
            </p>
            {items.map(({ label, to, icon: Icon, end, showDot }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                onClick={onCloseMobile}
                className={({ isActive }) =>
                  `flex items-center justify-between gap-3 rounded-xl px-3.5 py-3 text-sm transition ${
                    isActive
                      ? 'bg-[#eaf3ed] font-semibold text-[#18422f] ring-1 ring-inset ring-[#18422f]/35'
                      : 'font-medium text-[#4a5650] hover:bg-[#f4f7f5] hover:text-[#111814]'
                  }`
                }
              >
                <span className="flex items-center gap-3">
                  <Icon className="h-[18px] w-[18px] shrink-0" />
                  <span>{label}</span>
                </span>
                {showDot && unreadCount > 0 && (
                  <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#18422f] px-1.5 text-[10px] font-bold text-white">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </NavLink>
            ))}
          </nav>
        </div>

        <div className="mt-4 space-y-2">
          <div className="rounded-2xl border border-[#e1e7e3] bg-[#fafbfa] p-3">
            {user ? (
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate text-xs font-bold text-[#111814]">{user.fullName}</p>
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-[#18422f]">
                    {role === 'OWNER' ? 'Facility Owner' : role === 'ADMIN' ? 'Admin' : 'Player'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="shrink-0 cursor-pointer rounded-lg border border-rose-200 bg-white px-2.5 py-1.5 text-[11px] font-bold text-[#a33333] hover:bg-rose-50"
                >
                  Sign out
                </button>
              </div>
            ) : (
              <div className="space-y-2">
                <p className="text-[11px] font-medium text-[#5c6862]">
                  Sign in to book courts &amp; join matches
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => goToWorkspace('/login')}
                    className="cursor-pointer rounded-xl bg-[#18422f] px-3 py-2 text-xs font-bold text-white"
                  >
                    Sign in
                  </button>
                  <button
                    type="button"
                    onClick={() => goToWorkspace('/register')}
                    className="cursor-pointer rounded-xl border border-[#e1e7e3] bg-white px-3 py-2 text-xs font-bold text-[#18422f]"
                  >
                    Create account
                  </button>
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => setSwitcherOpen(true)}
            className="w-full cursor-pointer rounded-2xl border border-[#e1e7e3] bg-[#f8faf8] p-3.5 text-left transition hover:bg-[#eaf3ed]"
          >
            <div className="flex items-center gap-2 text-xs font-semibold text-[#18422f]">
              <IconGrid className="h-4 w-4" />
              <span>Switch workspace</span>
            </div>
            <p className="mt-0.5 text-[11px] text-[#66716b]">Player · Owner · Admin</p>
          </button>
        </div>
      </aside>

      {/* Mobile App-Style Fixed Bottom Navigation Bar */}
      <nav
        aria-label="Quick navigation"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-[#e1e7e3] bg-white/95 backdrop-blur-md lg:hidden"
        style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
      >
        <div className="grid grid-cols-5">
          {mobileBottomItems.map(({ label, to, icon: Icon, end, showDot }) => {
            const shortLabel = label
              .replace('Explore Venues', 'Explore')
              .replace('My Bookings', 'Bookings')
              .replace('Community Matches', 'Matches')
              .replace('Notifications', 'Alerts')
              .replace('Facility Approvals', 'Approvals')
              .replace('My Facilities', 'Venues')
              .replace('Add Facility', 'Add');
            return (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) =>
                  `relative flex flex-col items-center justify-center gap-0.5 py-2 text-[10px] font-semibold transition active:scale-95 ${
                    isActive ? 'text-[#18422f]' : 'text-[#6d7872]'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <span
                      className={`relative grid h-7 w-10 place-items-center rounded-full transition-all ${
                        isActive ? 'bg-[#eaf3ed]' : ''
                      }`}
                    >
                      <Icon className="h-[18px] w-[18px]" />
                      {showDot && unreadCount > 0 && (
                        <span className="animate-pulse-soft absolute right-1.5 top-0.5 h-2 w-2 rounded-full bg-[#18422f] ring-2 ring-white" />
                      )}
                    </span>
                    <span className="truncate">{shortLabel}</span>
                  </>
                )}
              </NavLink>
            );
          })}
        </div>
      </nav>

      {/* Switch Workspace Modal */}
      <Modal
        open={switcherOpen}
        title="Switch workspace"
        subtitle="Navigate between QuickCourt workspaces or sign in with another account."
        onClose={() => setSwitcherOpen(false)}
        maxWidth="max-w-md"
      >
        <div className="space-y-2.5">
          <button
            type="button"
            onClick={() => goToWorkspace('/user')}
            className="w-full cursor-pointer rounded-xl border border-[#e1e7e3] bg-white px-4 py-3 text-left transition hover:border-[#cde2d6] hover:bg-[#f7faf8]"
          >
            <p className="text-sm font-semibold text-[#111814]">Player workspace</p>
            <p className="text-xs text-[#66716b]">Book courts, join open matches &amp; invite players</p>
          </button>
          <button
            type="button"
            onClick={() => goToWorkspace(role === 'OWNER' || role === 'ADMIN' ? '/manager' : '/login')}
            className="w-full cursor-pointer rounded-xl border border-[#e1e7e3] bg-white px-4 py-3 text-left transition hover:border-[#cde2d6] hover:bg-[#f7faf8]"
          >
            <p className="text-sm font-semibold text-[#111814]">Facility owner workspace</p>
            <p className="text-xs text-[#66716b]">
              {role === 'OWNER' || role === 'ADMIN'
                ? 'Manage venues, courts, hours & bookings'
                : 'Sign in with a Facility Owner account'}
            </p>
          </button>
          <button
            type="button"
            onClick={() => goToWorkspace(role === 'ADMIN' ? '/admin' : '/login')}
            className="w-full cursor-pointer rounded-xl border border-[#e1e7e3] bg-white px-4 py-3 text-left transition hover:border-[#cde2d6] hover:bg-[#f7faf8]"
          >
            <p className="text-sm font-semibold text-[#111814]">Admin console</p>
            <p className="text-xs text-[#66716b]">
              {role === 'ADMIN'
                ? 'Approve venues, settle refunds & manage users'
                : 'Sign in with an Admin account'}
            </p>
          </button>
          <div className="flex gap-2 pt-1">
            {user ? (
              <button
                type="button"
                onClick={handleLogout}
                className="flex-1 cursor-pointer rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm font-semibold text-[#a33333] transition hover:bg-rose-100"
              >
                Sign out ({user.fullName?.split(' ')[0]})
              </button>
            ) : (
              <button
                type="button"
                onClick={() => goToWorkspace('/register')}
                className="flex-1 cursor-pointer rounded-xl border border-[#e1e7e3] bg-white px-4 py-2.5 text-sm font-semibold text-[#18422f] transition hover:bg-[#eaf3ed]"
              >
                Create account
              </button>
            )}
            <button
              type="button"
              onClick={() => goToWorkspace('/login')}
              className="flex-1 cursor-pointer rounded-xl bg-[#18422f] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#133626]"
            >
              {user ? 'Switch account' : 'Sign in'}
            </button>
          </div>
        </div>
      </Modal>
    </>
  );
}
