import BrainLogo from "./BrainLogo";
import "./LoadingScreen.css";

interface LoadingScreenProps {
  mensaje?: string;
  error?: string | null;
  onRetry?: () => void;
}

export default function LoadingScreen({
  mensaje = "Cargando...",
  error = null,
  onRetry,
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
            {onRetry && (
              <button
                type="button"
                className="loading-screen-retry"
                onClick={onRetry}
              >
                Reintentar
              </button>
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
