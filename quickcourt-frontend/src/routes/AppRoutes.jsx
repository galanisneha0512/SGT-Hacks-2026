import { Routes, Route, Navigate } from 'react-router-dom';

// Layouts & Guards
import AuthLayout from '../components/layout/AuthLayout.jsx';
import DashboardLayout from '../components/layout/DashboardLayout.jsx';
import ProtectedRoute from './ProtectedRoute.jsx';
import RoleRedirect from '../features/auth/components/RoleRedirect.jsx';

// Auth Pages
import Login from '../features/auth/pages/Login.jsx';
import Register from '../features/auth/pages/Register.jsx';
import ForgotPassword from '../features/auth/pages/ForgotPassword.jsx';

// User / Player Pages
import UserDashboard from '../features/user/pages/UserDashboard.jsx';
import ExploreFacilities from '../features/user/pages/ExploreFacilities.jsx';
import FacilityDetails from '../features/user/pages/FacilityDetails.jsx';
import BookingCheckout from '../features/user/pages/BookingCheckout.jsx';
import MyBookings from '../features/user/pages/MyBookings.jsx';
import FindPlayers from '../features/user/pages/FindPlayers.jsx';
import CommunityMatches from '../features/user/pages/CommunityMatches.jsx';
import MyMatches from '../features/user/pages/MyMatches.jsx';
import MyEnquiries from '../features/user/pages/MyEnquiries.jsx';
import Notifications from '../features/user/pages/Notifications.jsx';
import UserProfile from '../features/user/pages/UserProfile.jsx';

// Admin Pages
import AdminDashboard from '../features/admin/pages/AdminDashboard.jsx';
import ManageUsers from '../features/admin/pages/ManageUsers.jsx';
import AdminManageBookings from '../features/admin/pages/ManageBookings.jsx';
import ManageFacilities from '../features/admin/pages/ManageFacilities.jsx';
import FacilityApprovals from '../features/admin/pages/FacilityApprovals.jsx';
import ManagePayments from '../features/admin/pages/ManagePayments.jsx';
import Analytics from '../features/admin/pages/Analytics.jsx';

// Facility Owner / Manager Pages
import ManagerDashboard from '../features/facility-manager/pages/ManagerDashboard.jsx';
import MyFacilities from '../features/facility-manager/pages/MyFacilities.jsx';
import AddFacility from '../features/facility-manager/pages/AddFacility.jsx';
import EditFacility from '../features/facility-manager/pages/EditFacility.jsx';
import ManageCourts from '../features/facility-manager/pages/ManageCourts.jsx';
import ManageAvailability from '../features/facility-manager/pages/ManageAvailability.jsx';
import ManagerManageBookings from '../features/facility-manager/pages/ManageBookings.jsx';
import ManageEnquiries from '../features/facility-manager/pages/ManageEnquiries.jsx';
import RevenueDashboard from '../features/facility-manager/pages/RevenueDashboard.jsx';
import ManagerProfile from '../features/facility-manager/pages/ManagerProfile.jsx';

export default function AppRoutes() {
  return (
    <Routes>
      {/* Public Auth Routes */}
      <Route element={<AuthLayout />}>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
      </Route>

      <Route path="/redirect" element={<RoleRedirect />} />
      <Route path="/" element={<Navigate to="/user/explore" replace />} />

      {/* Public Discovery Routes inside DashboardLayout */}
      <Route path="/user" element={<DashboardLayout />}>
        <Route path="explore" element={<ExploreFacilities />} />
        <Route path="facilities/:facilityId" element={<FacilityDetails />} />
      </Route>

      {/* Authenticated Player Routes */}
      <Route element={<ProtectedRoute roles={['PLAYER', 'OWNER', 'ADMIN']} />}>
        <Route path="/user" element={<DashboardLayout />}>
          <Route index element={<UserDashboard />} />
          <Route path="bookings" element={<MyBookings />} />
          <Route path="bookings/:bookingId/checkout" element={<BookingCheckout />} />
          <Route path="players" element={<FindPlayers />} />
          <Route path="community" element={<CommunityMatches />} />
          <Route path="matches" element={<MyMatches />} />
          <Route path="enquiries" element={<MyEnquiries />} />
          <Route path="notifications" element={<Notifications />} />
          <Route path="profile" element={<UserProfile />} />
        </Route>
      </Route>

      {/* Admin Routes */}
      <Route element={<ProtectedRoute roles={['ADMIN']} />}>
        <Route path="/admin" element={<DashboardLayout section="admin" />}>
          <Route index element={<AdminDashboard />} />
          <Route path="approvals" element={<FacilityApprovals />} />
          <Route path="facilities" element={<ManageFacilities />} />
          <Route path="users" element={<ManageUsers />} />
          <Route path="bookings" element={<AdminManageBookings />} />
          <Route path="payments" element={<ManagePayments />} />
          <Route path="analytics" element={<Analytics />} />
        </Route>
      </Route>

      {/* Facility Owner / Manager Routes */}
      <Route element={<ProtectedRoute roles={['OWNER', 'ADMIN']} />}>
        <Route path="/manager" element={<DashboardLayout section="manager" />}>
          <Route index element={<ManagerDashboard />} />
          <Route path="facilities" element={<MyFacilities />} />
          <Route path="facilities/new" element={<AddFacility />} />
          <Route path="facilities/:facilityId/edit" element={<EditFacility />} />
          <Route path="courts" element={<ManageCourts />} />
          <Route path="availability" element={<ManageAvailability />} />
          <Route path="bookings" element={<ManagerManageBookings />} />
          <Route path="enquiries" element={<ManageEnquiries />} />
          <Route path="revenue" element={<RevenueDashboard />} />
          <Route path="profile" element={<ManagerProfile />} />
        </Route>
      </Route>

      {/* Fallback */}
      <Route path="*" element={<Navigate to="/user/explore" replace />} />
    </Routes>
  );
}
