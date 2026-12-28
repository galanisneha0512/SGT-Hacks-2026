import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth.js';
import Modal from '../common/Modal.jsx';
import BrandLogo from '../common/BrandLogo.jsx';
import {
  IconGrid,
  IconChevronDown,
} from '../common/Icons.jsx';

export default function Sidebar({ section = 'user', items = [], unreadCount = 0 }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [switcherOpen, setSwitcherOpen] = useState(false);

  const role = String(user?.role || '').toUpperCase();
  const workspaceLabel =
    section === 'admin'
      ? 'Admin workspace'
      : section === 'manager'
        ? 'Facility owner'
        : 'Player workspace';

  function goToWorkspace(path) {
    setSwitcherOpen(false);
    navigate(path);
  }

  return (
    <>
      {/* Desktop Fixed-Width Sidebar */}
      <aside className="hidden w-[252px] shrink-0 border-r border-[#e8ece9] bg-white lg:flex lg:flex-col">
        <div className="sticky top-0 flex h-screen flex-col justify-between p-4">
          <div className="space-y-6">
            {/* Brand */}
            <div className="px-2 pt-2">
              <BrandLogo to={section === 'admin' ? '/admin' : section === 'manager' ? '/manager' : '/user'} />
            </div>

            {/* Navigation */}
            <div>
              <p className="mb-2.5 px-3 text-[11px] font-bold uppercase tracking-[0.12em] text-[#6d7872]">
                {section === 'admin' ? 'Admin' : section === 'manager' ? 'Owner' : 'Workspace'}
              </p>
              <nav className="space-y-1">
                {items.map(({ label, to, icon: Icon, end, showDot }) => (
                  <NavLink
                    key={to}
                    to={to}
                    end={end}
                    className={({ isActive }) =>
                      `flex items-center justify-between gap-2.5 rounded-xl px-3 py-2.5 text-[14px] transition ${
                        isActive
                          ? 'bg-[#eaf3ed] font-semibold text-[#18422f] ring-1 ring-inset ring-[#18422f]/55'
                          : 'font-medium text-[#4a5650] hover:bg-[#f4f7f5] hover:text-[#111814]'
                      }`
                    }
                  >
                    <span className="flex items-center gap-3 min-w-0">
                      <Icon className="h-[18px] w-[18px] shrink-0" />
                      <span className="truncate">{label}</span>
                    </span>
                    {showDot && unreadCount > 0 && (
                      <span className="h-2 w-2 shrink-0 rounded-full bg-[#3f7a5b]" />
                    )}
                  </NavLink>
                ))}
              </nav>
            </div>
          </div>

          {/* Bottom Workspace Switcher Card */}
          <div className="pt-4">
            <button
              type="button"
              onClick={() => setSwitcherOpen(true)}
              className="w-full cursor-pointer rounded-2xl border border-[#e8ece9] bg-[#f8faf8] p-3.5 text-left transition hover:border-[#cde2d6] hover:bg-[#f2f7f4]"
            >
              <div className="flex items-center gap-2 text-xs font-bold text-[#18422f]">
                <IconGrid className="h-4 w-4" />
                <span>{workspaceLabel}</span>
              </div>
              <div className="mt-1.5 flex items-center gap-1 text-xs font-medium text-[#5c6862]">
                <span>Switch workspace</span>
                <IconChevronDown className="h-3.5 w-3.5" />
              </div>
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile / Tablet Header Strip + Horizontal Nav Pills */}
      <div className="border-b border-[#e8ece9] bg-white lg:hidden">
        <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 sm:px-6 sm:py-3">
          <BrandLogo to="/user" size="sm" />
          <button
            type="button"
            onClick={() => setSwitcherOpen(true)}
            className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#e4e9e6] bg-[#f7faf8] px-2.5 py-1.5 text-[11px] font-semibold text-[#18422f] sm:px-3 sm:text-xs"
          >
            <IconGrid className="h-3.5 w-3.5 shrink-0" />
            <span>{workspaceLabel}</span>
          </button>
        </div>
        <nav className="no-scrollbar flex snap-x items-center gap-1.5 overflow-x-auto bg-[#18422f] px-3.5 py-2.5 sm:px-6">
          {items.map(({ label, to, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `shrink-0 snap-start rounded-full px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap transition ${
                  isActive
                    ? 'bg-[#2f7a55] text-white ring-1 ring-white/55'
                    : 'bg-white/10 text-white hover:bg-white/20'
                }`
              }
            >
              {label}
            </NavLink>
          ))}
        </nav>
      </div>

      {/* Switch Workspace Modal (matching screenshot 5) */}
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
            className="w-full cursor-pointer rounded-xl border border-[#e4e9e6] bg-white px-4 py-3 text-sm font-semibold text-[#111814] transition hover:border-[#cde2d6] hover:bg-[#f7faf8]"
          >
            Player workspace
          </button>
          <button
            type="button"
            onClick={() => goToWorkspace(role === 'OWNER' || role === 'ADMIN' ? '/manager' : '/login')}
            className="w-full cursor-pointer rounded-xl border border-[#e4e9e6] bg-white px-4 py-3 text-sm font-semibold text-[#111814] transition hover:border-[#cde2d6] hover:bg-[#f7faf8]"
          >
            Facility owner workspace
          </button>
          <button
            type="button"
            onClick={() => goToWorkspace(role === 'ADMIN' ? '/admin' : '/login')}
            className="w-full cursor-pointer rounded-xl border border-[#e4e9e6] bg-white px-4 py-3 text-sm font-semibold text-[#111814] transition hover:border-[#cde2d6] hover:bg-[#f7faf8]"
          >
            Admin console
          </button>
          <button
            type="button"
            onClick={() => goToWorkspace('/login')}
            className="w-full cursor-pointer rounded-xl bg-[#18422f] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#133626]"
          >
            {user ? 'Switch account / Sign in' : 'Protected admin sign in'}
          </button>
        </div>
      </Modal>
    </>
  );
}
