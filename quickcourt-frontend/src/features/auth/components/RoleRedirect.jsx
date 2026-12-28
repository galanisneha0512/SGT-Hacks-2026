import { Navigate } from 'react-router-dom';
import { useAuth } from '../../../hooks/useAuth.js';

export default function RoleRedirect() {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (!user) return <Navigate to="/login" replace />;

  const role = String(user.role || 'PLAYER').toUpperCase();
  if (role === 'ADMIN') return <Navigate to="/admin" replace />;
  if (role === 'OWNER' || role === 'FACILITY_MANAGER') {
    return <Navigate to="/manager" replace />;
  }
  return <Navigate to="/user" replace />;
}
