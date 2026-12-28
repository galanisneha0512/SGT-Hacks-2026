git pull origin masterimport { Navigate } from "react-router-dom";
import { useAuth } from "../../../hooks/useAuth.js";
export default function RoleRedirect() {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  const role = String(user.role || "USER").toUpperCase();
  return (
    <Navigate
      to={
        role === "ADMIN"
          ? "/admin"
          : role === "FACILITY_MANAGER"
            ? "/manager"
            : "/user"
      }
      replace
    />
  );
}
