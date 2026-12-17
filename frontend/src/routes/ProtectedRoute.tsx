import { ReactNode } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { UserRole } from "../types/user";

type ProtectedRouteProps = {
  children: ReactNode;
  role: UserRole;
};

export default function ProtectedRoute({ children, role }: ProtectedRouteProps) {
  const { token, role: userRole } = useAuth();
  const location = useLocation();

  // not logged in, go to the login page for this area and come back after
  if (!token || !userRole) {
    return (
      <Navigate
        to={`/login/${role}`}
        replace
        state={{ from: location.pathname }}
      />
    );
  }

  // logged in with the other role
  if (role !== userRole) {
    return <Navigate to={`/${userRole}`} replace />;
  }

  return <>{children}</>;
}
