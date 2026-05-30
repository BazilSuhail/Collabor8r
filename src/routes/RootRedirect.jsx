import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import SessionLoader from "../components/auth/SessionLoader.jsx";

export default function RootRedirect() {
  const { status } = useAuth();
  if (status === "loading") return <SessionLoader />;
  return <Navigate to={status === "authenticated" ? "/dashboard" : "/login"} replace />;
}
