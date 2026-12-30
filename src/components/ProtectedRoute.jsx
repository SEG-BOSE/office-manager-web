import { Navigate } from "react-router";
import { useAuth } from "../context/AuthContext";

export default function ProtectedRoute({ role, children }) {
  const auth = useAuth();
  if (auth.loading) return <main className="card">Loading...</main>;
  if (!auth.user) return <Navigate to="/login" replace />;
  if (auth.role !== role) return <Navigate to={`/${auth.role}`} replace />;
  return children;
}