import BrainLogo from "./BrainLogo";
import "./LoadingScreen.css";

interface LoadingScreenProps {
  mensaje?: string;
  error?: string | null;
  onRetry?: () => void;
  onLogout?: () => void;
}

export default function LoadingScreen({
  mensaje = "Cargando...",
  error = null,
  onRetry,
  onLogout,
}: LoadingScreenProps) {
  return (
    <div className="loading-screen" role="status" aria-live="polite">
      <div className="loading-screen-card">
        <div className="loading-screen-logo">
          <BrainLogo width={48} height={48} animated={!error} />
        </div>

        {error ? (
          <>
            <h2 className="loading-screen-title">No se pudo cargar tu perfil</h2>
            <p className="loading-screen-text">{error}</p>
            {(onRetry || onLogout) && (
              <div className="loading-screen-actions">
                {onRetry && (
                  <button
                    type="button"
                    className="loading-screen-retry"
                    onClick={onRetry}
                  >
                    Reintentar
                  </button>
                )}
                {onLogout && (
                  <button
                    type="button"
                    className="loading-screen-logout"
                    onClick={onLogout}
                  >
                    Cerrar sesión y volver al login
                  </button>
                )}
              </div>
            )}
          </>
        ) : (
          <>
            <div className="loading-spinner" aria-hidden="true" />
            <p className="loading-screen-text">{mensaje}</p>
          </>
        )}
      </div>
    </div>
  );
}
