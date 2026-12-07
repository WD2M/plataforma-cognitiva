import type { ReactNode } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { cerrarSesion } from "../services/authService";
import LoadingScreen from "../components/LoadingScreen";

interface Props {
  children: ReactNode;
  allowAdmin?: boolean;
}

export default function OnboardingGuard({
  children,
  allowAdmin = false,
}: Props) {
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
    return <LoadingScreen mensaje="Cargando tu perfil..." />;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (!perfil) {
    return (
      <LoadingScreen
        error={
          profileError ||
          "No fue posible obtener la información de tu perfil en este momento."
        }
        onRetry={recargarPerfil}
        onLogout={handleCerrarSesionYVolver}
      />
    );
  }

  // El administrador tiene su panel y navegación exclusivos; no debe caer en las vistas de participante
  const esAdmin = perfil.rol?.toLowerCase() === "administrador";
  if (esAdmin && !allowAdmin) {
    return <Navigate to="/administracion" replace />;
  }

  if (!esAdmin && perfil.estado !== true) {
    return <Navigate to="/formularioinicial" replace />;
  }

  return <>{children}</>;
}