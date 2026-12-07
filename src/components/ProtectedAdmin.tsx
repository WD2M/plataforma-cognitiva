import { Navigate, useNavigate } from "react-router-dom";
import type { ReactNode } from "react";

import { useAuth } from "../context/AuthContext";
import { cerrarSesion } from "../services/authService";
import LoadingScreen from "./LoadingScreen";

interface Props {
  children: ReactNode;
}

function ProtectedAdmin({ children }: Props) {
  const { user, perfil, loading, verificandoAcceso, profileError, recargarPerfil } =
    useAuth();
  const navigate = useNavigate();

  const handleCerrarSesionYVolver = async () => {
    try {
      await cerrarSesion();
    } catch (err) {
      console.error("Error cerrando sesión:", err);
    } finally {
      navigate("/login", { replace: true });
    }
  };

  if (loading || verificandoAcceso) {
    return <LoadingScreen mensaje="Verificando permisos de administrador..." />;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (!perfil) {
    return (
      <LoadingScreen
        error={
          profileError ||
          "No fue posible verificar tu perfil de administrador."
        }
        onRetry={recargarPerfil}
        onLogout={handleCerrarSesionYVolver}
      />
    );
  }

  if (perfil.rol?.toLowerCase() !== "administrador") {
    return (
      <Navigate
        to={perfil.estado === true ? "/inicio" : "/formularioinicial"}
        replace
      />
    );
  }

  return <>{children}</>;
}

export default ProtectedAdmin;