import { Navigate } from "react-router-dom";
import type { ReactNode } from "react";

import { useAuth } from "../context/AuthContext";
import LoadingScreen from "./LoadingScreen";

interface Props {
  children: ReactNode;
  disallowAdmin?: boolean;
}

function ProtectedRoute({ children, disallowAdmin = false }: Props) {
  const { user, perfil, loading, verificandoAcceso } = useAuth();

  if (loading || verificandoAcceso) {
    return <LoadingScreen mensaje="Verificando sesión..." />;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (disallowAdmin && perfil?.rol?.toLowerCase() === "administrador") {
    return <Navigate to="/administracion" replace />;
  }

  return <>{children}</>;
}
export default ProtectedRoute;
