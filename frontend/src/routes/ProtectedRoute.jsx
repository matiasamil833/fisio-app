import { Navigate } from "react-router-dom";
import { useAuthStore } from "../store/authStore";

/**
 * Protege una ruta exigiendo autenticación y, opcionalmente, un conjunto de roles permitidos.
 * Uso: <ProtectedRoute roles={["administrador"]}><AdminPage /></ProtectedRoute>
 */
export default function ProtectedRoute({ children, roles }) {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated());
  const user = useAuthStore((s) => s.user);

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (roles && roles.length > 0 && !roles.includes(user?.rol)) {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
}
