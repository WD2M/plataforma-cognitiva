import type { ReactNode } from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import LoadingScreen from "../components/LoadingScreen";

interface Props {
  children: ReactNode;
}

export default function OnboardingGuard({ children }: Props) {
  const { user, perfil, loading, profileError, recargarPerfil } = useAuth();

  if (loading) {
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
      />
    );
  }

  // El administrador no requiere diligenciar el formulario inicial de participante
  const esAdmin = perfil.rol?.toLowerCase() === "administrador";
  if (!esAdmin && perfil.estado !== true) {
    return <Navigate to="/formularioinicial" replace />;
  }

  return <>{children}</>;
}