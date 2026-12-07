import { useRef, useState, type MouseEvent } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  KeyRound,
  Mail,
  ShieldCheck,
} from "lucide-react";
import "../Login/Login.css";
import "./RecuperarContrasena.css";
import BrainLogo from "../../components/BrainLogo";
import NeuralStage3D from "../../components/NeuralStage3D";
import { enviarRecuperacionContrasena } from "../../services/authService";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function RecuperarContrasena() {
  const pointerRef = useRef({ x: 0, y: 0 });
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [enviado, setEnviado] = useState(false);
  const [cargando, setCargando] = useState(false);

  const handleInfoMouseMove = (e: MouseEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    pointerRef.current = {
      x: ((e.clientX - rect.left) / rect.width) * 2 - 1,
      y: ((e.clientY - rect.top) / rect.height) * 2 - 1,
    };
  };

  const handleInfoMouseLeave = () => {
    pointerRef.current = { x: 0, y: 0 };
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");
    setEnviado(false);

    const emailLimpio = email.trim();
    if (!EMAIL_REGEX.test(emailLimpio)) {
      setError("Ingresa un correo electrónico con formato válido.");
      return;
    }

    try {
      setCargando(true);
      await enviarRecuperacionContrasena(emailLimpio);
      setEnviado(true);
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code;
      if (code === "auth/user-not-found") {
        // Mensaje neutro para no revelar si el correo está registrado
        setEnviado(true);
      } else if (code === "auth/invalid-email") {
        setError("El correo electrónico ingresado no es válido.");
      } else if (code === "auth/too-many-requests") {
        setError(
          "Demasiadas solicitudes en poco tiempo. Espera unos minutos e intenta de nuevo."
        );
      } else if (code === "auth/network-request-failed") {
        setError(
          "Error de conexión. Verifica tu internet e intenta nuevamente."
        );
      } else {
        setError(
          "No fue posible procesar la solicitud en este momento. Intenta nuevamente."
        );
      }
    } finally {
      setCargando(false);
    }
  };

  return (
    <div className="login-page">
      <section
        className="login-info"
        onMouseMove={handleInfoMouseMove}
        onMouseLeave={handleInfoMouseLeave}
      >
        <NeuralStage3D
          pointerRef={pointerRef}
          className="login-neural-stage"
          theme="light"
        />

        <div className="brand">
          <div className="brand-icon">
            <BrainLogo width={34} height={34} variant="white" />
          </div>
          <span>Increase</span>
        </div>

        <div className="info-content">
          <span className="welcome-tag">RECUPERACIÓN DE ACCESO</span>

          <h1>
            Recupera tu
            <br />
            <span>acceso seguro.</span>
          </h1>

          <p>
            Te enviaremos un enlace a tu correo electrónico registrado para que
            puedas restablecer tu contraseña de forma rápida y segura.
          </p>

          <div className="info-features">
            <div className="feature">
              <div className="feature-icon">
                <KeyRound size={18} strokeWidth={1.75} aria-hidden="true" />
              </div>
              <div>
                <strong>Enlace temporal</strong>
                <span>Válido para participantes y administradores.</span>
              </div>
            </div>

            <div className="feature">
              <div className="feature-icon">
                <ShieldCheck size={18} strokeWidth={1.75} aria-hidden="true" />
              </div>
              <div>
                <strong>Protección de cuenta</strong>
                <span>Tu información y progreso permanecen resguardados.</span>
              </div>
            </div>
          </div>
        </div>

        <div className="info-footer">© 2026 Increase</div>
      </section>

      <section className="login-form-section">
        <div className="login-container">
          <div className="mobile-logo">
            <div className="brand-icon">
              <BrainLogo width={32} height={32} />
            </div>
            <span>Increase</span>
          </div>

          <Link to="/login" className="recover-back-link">
            <ArrowLeft size={16} strokeWidth={1.75} aria-hidden="true" />
            <span>Volver al inicio de sesión</span>
          </Link>

          <div className="login-header">
            <h2>¿Olvidaste tu contraseña?</h2>
            <p>
              Ingresa tu correo electrónico y te enviaremos las instrucciones
              para restablecerla.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="login-form" noValidate>
            <div className="input-group">
              <label htmlFor="recover-email">Correo electrónico</label>

              <div className="input-wrapper">
                <span className="input-icon">
                  <Mail size={18} strokeWidth={1.75} aria-hidden="true" />
                </span>

                <input
                  id="recover-email"
                  type="email"
                  placeholder="correo@ejemplo.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={cargando}
                  required
                />
              </div>
            </div>

            {error && (
              <div className="form-error" role="alert">
                {error}
              </div>
            )}

            {enviado && (
              <div className="recover-success" role="status">
                <CheckCircle2 size={18} strokeWidth={2} aria-hidden="true" />
                <div>
                  <strong>Solicitud enviada</strong>
                  <p>
                    Si existe una cuenta asociada a este correo electrónico,
                    recibirás un enlace para restablecer tu contraseña. Por
                    favor revisa tu bandeja de entrada o la carpeta de spam.
                  </p>
                </div>
              </div>
            )}

            <button
              type="submit"
              className="login-button"
              disabled={cargando}
            >
              <span>
                {cargando
                  ? "Enviando enlace..."
                  : "Enviar enlace de recuperación"}
              </span>
              <ArrowRight size={18} strokeWidth={1.75} aria-hidden="true" />
            </button>
          </form>

          <p className="register-text">
            ¿Recordaste tu contraseña? <Link to="/login">Iniciar sesión</Link>
          </p>
        </div>
      </section>
    </div>
  );
}

export default RecuperarContrasena;
