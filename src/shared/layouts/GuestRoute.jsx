import { Navigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { ROLE_DASHBOARD } from "../../types";
import { Loader } from "../components/Loader";

export function GuestRoute({ children }) {
  const { token, user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-surface">
        <Loader />
      </div>
    );
  }

  if (token && user) {
    const savedRoute = sessionStorage.getItem("ic_last_route");
    if (savedRoute) sessionStorage.removeItem("ic_last_route");
    const target =
      savedRoute && savedRoute.startsWith(`/${user.role}`)
        ? savedRoute
        : ROLE_DASHBOARD[user.role];
    return <Navigate to={target} replace />;
  }

  return <>{children}</>;
}
