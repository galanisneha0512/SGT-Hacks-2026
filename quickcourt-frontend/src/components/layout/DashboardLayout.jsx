import { Outlet } from 'react-router-dom';
import Navbar from './Navbar.jsx';
import Sidebar from './Sidebar.jsx';
import Footer from './Footer.jsx';

const ADMIN_NAV = [
  { label: 'Overview', to: '/admin', icon: '📊', end: true },
  { label: 'Facility Approvals', to: '/admin/approvals', icon: '✅' },
  { label: 'All Facilities', to: '/admin/facilities', icon: '🏟️' },
  { label: 'Users', to: '/admin/users', icon: '👥' },
  { label: 'Bookings', to: '/admin/bookings', icon: '📅' },
  { label: 'Payments', to: '/admin/payments', icon: '💳' },
  { label: 'Analytics', to: '/admin/analytics', icon: '📈' },
];

const MANAGER_NAV = [
  { label: 'Dashboard', to: '/manager', icon: '📊', end: true },
  { label: 'My Facilities', to: '/manager/facilities', icon: '🏟️' },
  { label: 'Add Facility', to: '/manager/facilities/new', icon: '➕' },
  { label: 'Courts', to: '/manager/courts', icon: '🎾' },
  { label: 'Availability', to: '/manager/availability', icon: '🕒' },
  { label: 'Bookings', to: '/manager/bookings', icon: '📅' },
  { label: 'Revenue', to: '/manager/revenue', icon: '💰' },
  { label: 'Profile', to: '/manager/profile', icon: '👤' },
];

export default function DashboardLayout({ section }) {
  const sidebarConfig =
    section === 'admin'
      ? { title: 'Admin Console', subtitle: 'Platform Operations', items: ADMIN_NAV }
      : section === 'manager'
        ? { title: 'Owner Workspace', subtitle: 'Venue Management', items: MANAGER_NAV }
        : null;

  return (
    <div className="flex min-h-screen flex-col bg-[#f4f7f9]">
      <Navbar />
      <div className={`flex flex-1 ${sidebarConfig ? 'flex-col lg:flex-row' : ''}`}>
        {sidebarConfig && <Sidebar {...sidebarConfig} />}
        <main className="min-w-0 flex-1">
          <Outlet />
        </main>
      </div>
      <Footer />
    </div>
  );
}
