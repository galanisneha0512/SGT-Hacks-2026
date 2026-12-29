import { useCallback, useEffect, useRef, useState } from 'react';
import { Outlet } from 'react-router-dom';
import Navbar from './Navbar.jsx';
import Sidebar from './Sidebar.jsx';
import { useAuth } from '../../hooks/useAuth.js';
import { notificationService } from '../../services/notificationService.js';
import { playNotificationSound } from '../../utils/notificationSound.js';
import {
  IconHome,
  IconCompass,
  IconUsers,
  IconCalendar,
  IconTrophy,
  IconBell,
  IconUser,
  IconCheckCircle,
  IconBuilding,
  IconCard,
  IconChart,
  IconClock,
  IconPlus,
} from '../common/Icons.jsx';

const PLAYER_NAV = [
  { label: 'Home', to: '/user', icon: IconHome, end: true },
  { label: 'Explore Venues', to: '/user/explore', icon: IconCompass },
  { label: 'Find Players', to: '/user/players', icon: IconUsers },
  { label: 'My Bookings', to: '/user/bookings', icon: IconCalendar },
  { label: 'Community Matches', to: '/user/community', icon: IconTrophy },
  { label: 'Notifications', to: '/user/notifications', icon: IconBell, showDot: true },
  { label: 'Profile', to: '/user/profile', icon: IconUser },
];

const ADMIN_NAV = [
  { label: 'Overview', to: '/admin', icon: IconHome, end: true },
  { label: 'Facility Approvals', to: '/admin/approvals', icon: IconCheckCircle },
  { label: 'All Facilities', to: '/admin/facilities', icon: IconBuilding },
  { label: 'Users', to: '/admin/users', icon: IconUsers },
  { label: 'Bookings', to: '/admin/bookings', icon: IconCalendar },
  { label: 'Payments', to: '/admin/payments', icon: IconCard },
  { label: 'Analytics', to: '/admin/analytics', icon: IconChart },
];

const MANAGER_NAV = [
  { label: 'Dashboard', to: '/manager', icon: IconHome, end: true },
  { label: 'My Facilities', to: '/manager/facilities', icon: IconBuilding },
  { label: 'Add Facility', to: '/manager/facilities/new', icon: IconPlus },
  { label: 'Courts', to: '/manager/courts', icon: IconTrophy },
  { label: 'Availability', to: '/manager/availability', icon: IconClock },
  { label: 'Bookings', to: '/manager/bookings', icon: IconCalendar },
  { label: 'Enquiries', to: '/manager/enquiries', icon: IconBell },
  { label: 'Revenue', to: '/manager/revenue', icon: IconChart },
  { label: 'Profile', to: '/manager/profile', icon: IconUser },
];

export default function DashboardLayout({ section = 'user' }) {
  const { user } = useAuth();
  const [unreadCount, setUnreadCount] = useState(0);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const prevUnreadRef = useRef(null);

  const closeMobile = useCallback(() => setMobileMenuOpen(false), []);

  useEffect(() => {
    if (!user) {
      prevUnreadRef.current = null;
      return;
    }
    let active = true;
    const refresh = () => {
      notificationService
        .unreadCount()
        .then((res) => {
          if (!active) return;
          const next = res?.unreadCount || 0;
          if (prevUnreadRef.current !== null && next > prevUnreadRef.current) {
            playNotificationSound();
          }
          prevUnreadRef.current = next;
          setUnreadCount(next);
        })
        .catch(() => {
          if (active) setUnreadCount(0);
        });
    };

    refresh();
    const interval = setInterval(refresh, 15000);
    window.addEventListener('qc:notifications', refresh);
    return () => {
      active = false;
      clearInterval(interval);
      window.removeEventListener('qc:notifications', refresh);
    };
  }, [user]);

  const effectiveUnread = user ? unreadCount : 0;
  const items =
    section === 'admin' ? ADMIN_NAV : section === 'manager' ? MANAGER_NAV : PLAYER_NAV;

  return (
    <div className="flex min-h-screen flex-col bg-white lg:flex-row">
      <Sidebar
        section={section}
        items={items}
        unreadCount={effectiveUnread}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={closeMobile}
      />
      <div className="flex min-w-0 flex-1 flex-col bg-white">
        <Navbar
          unreadCount={effectiveUnread}
          onOpenMenu={() => setMobileMenuOpen(true)}
        />
        <main className="pb-mobile-nav min-w-0 flex-1 bg-white">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
