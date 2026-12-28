import { Navigate } from 'react-router-dom';
import { useAuth } from '../../../hooks/useAuth.js';
import { getHomePathForRole } from '../../../utils/constants.js';
import Loader from '../../../components/common/Loader.jsx';

export default function RoleRedirect() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen grid place-items-center bg-slate-50">
        <Loader label="Redirecting..." />
      </div>
    );
  }

  if (!user) return <Navigate to="/login" replace />;
  return <Navigate to={getHomePathForRole(user.role)} replace />;
}
