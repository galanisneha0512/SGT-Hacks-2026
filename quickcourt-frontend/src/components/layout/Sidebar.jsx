import { NavLink } from 'react-router-dom';

export default function Sidebar({ title, subtitle, items = [] }) {
  return (
    <>
      {/* Desktop Rail */}
      <aside className="hidden w-64 shrink-0 border-r border-slate-200/80 bg-white lg:flex lg:flex-col">
        <div className="sticky top-16 p-4">
          {title && (
            <div className="mb-4 px-3 pt-1">
              <p className="text-[11px] font-bold uppercase tracking-wider text-brand-600">
                {title}
              </p>
              {subtitle && <p className="mt-0.5 text-xs text-slate-400">{subtitle}</p>}
            </div>
          )}
          <nav className="space-y-1">
            {items.map(({ label, to, icon, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                    isActive
                      ? 'bg-brand-50 font-semibold text-brand-700 ring-1 ring-inset ring-brand-200/60'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                  }`
                }
              >
                <span className="text-base leading-none opacity-85">{icon}</span>
                <span className="truncate">{label}</span>
              </NavLink>
            ))}
          </nav>
        </div>
      </aside>

      {/* Mobile Horizontal Tabs */}
      <div className="sticky top-16 z-30 overflow-x-auto border-b border-slate-200/80 bg-white px-4 py-2 lg:hidden">
        <nav className="flex items-center gap-1.5 min-w-max">
          {items.map(({ label, to, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `rounded-full px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap transition ${
                  isActive
                    ? 'bg-brand-600 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`
              }
            >
              {label}
            </NavLink>
          ))}
        </nav>
      </div>
    </>
  );
}
