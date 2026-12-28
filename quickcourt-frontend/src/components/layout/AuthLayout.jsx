import { Outlet } from 'react-router-dom';
import BrandLogo from '../common/BrandLogo.jsx';

export default function AuthLayout() {
  return (
    <div className="grid min-h-screen bg-[#f7faf8] lg:grid-cols-12">
      {/* Brand Hero Panel */}
      <aside className="relative hidden overflow-hidden bg-[#0f2b1e] p-12 text-white lg:col-span-6 lg:flex lg:flex-col lg:justify-between">
        <img
          src="/images/hero-badminton.jpg"
          alt="Indoor badminton court"
          className="absolute inset-0 h-full w-full object-cover opacity-55"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(160deg, rgba(11,32,22,0.92) 0%, rgba(16,46,32,0.78) 50%, rgba(11,32,22,0.94) 100%)',
          }}
        />
        <div className="relative z-10 flex items-center justify-between">
          <BrandLogo to="/user" light />
          <span className="rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-medium text-[#dceade] backdrop-blur-xs">
            Sports Booking Platform
          </span>
        </div>

        <div className="relative z-10 max-w-lg space-y-5">
          <h2 className="text-4xl font-extrabold leading-tight tracking-tight">
            Find your court.
            <br />
            Bring your game.
          </h2>
          <p className="text-base leading-relaxed text-[#d7e5dc]">
            Discover verified badminton, football turf, tennis, box cricket, and table tennis venues with real-time slot availability.
          </p>
          <div className="grid grid-cols-3 gap-3 pt-2">
            {[
              ['Real-time', 'Live court slot grids'],
              ['Verified', 'Admin-approved venues'],
              ['Seamless', 'UPI, card & cash pay'],
            ].map(([title, desc]) => (
              <div
                key={title}
                className="rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-xs"
              >
                <p className="text-sm font-bold text-[#dceade]">{title}</p>
                <p className="mt-1 text-xs text-[#c7d8cd]">{desc}</p>
              </div>
            ))}
          </div>
        </div>

        <p className="relative z-10 text-xs text-[#a9bfb1]">
          © {new Date().getFullYear()} QuickCourt · Built for players, facility owners, and admins.
        </p>
      </aside>

      {/* Form Panel */}
      <main className="flex items-center justify-center p-6 sm:p-10 lg:col-span-6">
        <div className="w-full max-w-md space-y-6">
          <div className="flex justify-center lg:hidden">
            <BrandLogo to="/user" />
          </div>
          <Outlet />
        </div>
      </main>
    </div>
  );
}
