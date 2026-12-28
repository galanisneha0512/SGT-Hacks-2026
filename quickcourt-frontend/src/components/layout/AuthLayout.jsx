import { Link, Outlet } from 'react-router-dom';

export default function AuthLayout() {
  return (
    <div className="min-h-screen grid lg:grid-cols-12 bg-[#f4f7f9]">
      {/* Brand Panel */}
      <aside className="relative hidden lg:col-span-6 lg:flex flex-col justify-between overflow-hidden bg-slate-950 p-12 text-white">
        <div
          className="pointer-events-none absolute inset-0 opacity-40"
          style={{
            background:
              'radial-gradient(circle at 20% 20%, #10b981 0%, transparent 45%), radial-gradient(circle at 85% 80%, #0ea5e9 0%, transparent 45%)',
          }}
        />
        <div className="relative z-10 flex items-center justify-between">
          <Link to="/user/explore" className="flex items-center gap-2.5">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-brand-500 text-slate-950 font-black text-lg">
              Q
            </span>
            <span className="text-xl font-black tracking-tight">
              QuickCourt<span className="text-brand-400">.</span>
            </span>
          </Link>
          <span className="rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs font-medium text-slate-300">
            Sports Venue Platform
          </span>
        </div>

        <div className="relative z-10 max-w-lg space-y-6">
          <h2 className="text-4xl font-bold leading-tight tracking-tight">
            Reserve top-rated courts in seconds.
          </h2>
          <p className="text-base leading-relaxed text-slate-300">
            Discover verified badminton, football turf, box cricket, pickleball, and table tennis venues near you with real-time slot availability.
          </p>
          <div className="grid grid-cols-3 gap-4 pt-2">
            {[
              ['Real-time', 'Live court slot grids'],
              ['Verified', 'Admin-approved venues'],
              ['Instant', 'Seamless UPI & card pay'],
            ].map(([title, desc]) => (
              <div
                key={title}
                className="rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur"
              >
                <p className="text-sm font-bold text-brand-400">{title}</p>
                <p className="mt-1 text-xs text-slate-300">{desc}</p>
              </div>
            ))}
          </div>
        </div>

        <p className="relative z-10 text-xs text-slate-400">
          © {new Date().getFullYear()} QuickCourt · Built for players, facility owners, and admins.
        </p>
      </aside>

      {/* Form Panel */}
      <main className="flex items-center justify-center p-6 sm:p-10 lg:col-span-6">
        <div className="w-full max-w-md space-y-6">
          <div className="flex justify-center lg:hidden">
            <Link to="/user/explore" className="flex items-center gap-2">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-brand-600 text-white font-black text-lg">
                Q
              </span>
              <span className="text-xl font-black tracking-tight text-slate-900">
                QuickCourt<span className="text-brand-600">.</span>
              </span>
            </Link>
          </div>
          <Outlet />
        </div>
      </main>
    </div>
  );
}
