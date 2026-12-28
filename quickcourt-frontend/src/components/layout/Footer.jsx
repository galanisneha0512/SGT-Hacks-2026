import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="border-t border-slate-200/80 bg-white">
      <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-5 text-xs text-slate-500 sm:px-6 lg:px-8">
        <p>
          <span className="font-bold text-slate-800">QuickCourt</span> · Instant sports court booking &amp; venue management.
        </p>
        <div className="flex items-center gap-4">
          <Link to="/user/explore" className="hover:text-slate-900">
            Explore Venues
          </Link>
          <Link to="/register" className="hover:text-slate-900">
            List Your Facility
          </Link>
          <span>© {new Date().getFullYear()}</span>
        </div>
      </div>
    </footer>
  );
}
