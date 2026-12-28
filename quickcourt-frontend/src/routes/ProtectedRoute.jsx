import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth.js';

// TODO: Set to false once backend /api/auth/login and JWT/RBAC are implemented
const DEV_BYPASS_AUTH = true;

export default function ProtectedRoute({ roles }) {
  const { user } = useAuth();

  if (DEV_BYPASS_AUTH) {
    return <Outlet />;
  }

  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(String(user.role || 'USER').toUpperCase())) {
    return <Navigate to="/redirect" replace />;
  }
  return <Outlet />;
}
