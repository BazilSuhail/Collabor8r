import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import SessionLoader from "../components/auth/SessionLoader.jsx";

// AuthContext status: "loading" while the session boots, then "authenticated" or "anonymous".
export default function RequireAuth() {
  const { status } = useAuth();
  const location = useLocation();
  if (status === "authenticated") return <Outlet />;
  if (status === "loading") return <SessionLoader />;
  return <Navigate to="/login" replace state={{ from: location }} />;
}
