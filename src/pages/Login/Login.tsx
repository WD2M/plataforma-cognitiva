import { useRef, useState, type MouseEvent } from "react";
import "./Login.css";
import { useNavigate } from "react-router-dom";
import {
  Activity,
  ArrowRight,
  Compass,
  Eye,
  EyeOff,
  Lock,
  Mail,
} from "lucide-react";
import { iniciarSesion } from "../../services/authService";
import BrainLogo from "../../components/BrainLogo";
import NeuralStage3D from "../../components/NeuralStage3D";

function Login() {
  const [showPassword, setShowPassword] = useState(false);
  const pointerRef = useRef({ x: 0, y: 0 });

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

  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [error, setError] = useState("");
  const [cargando, setCargando] = useState(false);

  const handleLogin = async (
    e: React.FormEvent<HTMLFormElement>
  ) => {
    e.preventDefault();

    setError("");

    try {
      setCargando(true);

      await iniciarSesion(email.trim(), password);

      navigate("/");
    } catch (error: any) {
      console.error(error);

      if (
        error.code === "auth/invalid-credential" ||
        error.code === "auth/user-not-found" ||
        error.code === "auth/wrong-password"
      ) {
        setError("Correo o contraseña incorrectos.");
      } else if (error.code === "auth/too-many-requests") {
        setError("Demasiados intentos fallidos. Intenta nuevamente más tarde.");
      } else {
        setError("No fue posible iniciar sesión.");
      }
    } finally {
      setCargando(false);
    }
  };

  return (
    <div className="login-page">
      {/* Panel izquierdo */}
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
          <span className="welcome-tag">PLATAFORMA INTERACTIVA</span>

          <h1>
            Explora.
            <br />
            Aprende.
            <br />
            <span>Descubre.</span>
          </h1>

          <p>
            Plataforma web de escenarios interactivos para la exploración
            y el entrenamiento de procesos cognitivos.
          </p>

          <div className="info-features">
            <div className="feature">
              <div className="feature-icon">
                <Compass size={18} strokeWidth={1.75} aria-hidden="true" />
              </div>
              <div>
                <strong>Escenarios interactivos</strong>
                <span>Experiencias diseñadas para el aprendizaje.</span>
              </div>
            </div>

            <div className="feature">
              <div className="feature-icon">
                <Activity size={18} strokeWidth={1.75} aria-hidden="true" />
              </div>
              <div>
                <strong>Seguimiento de resultados</strong>
                <span>Consulta tu progreso y desempeño.</span>
              </div>
            </div>
          </div>
        </div>

        <div className="info-footer">
          © 2026 Increase
        </div>
      </section>

      {/* Panel derecho */}
      <section className="login-form-section">
        <div className="login-container">
          <div className="mobile-logo">
            <div className="brand-icon">
              <BrainLogo width={32} height={32} />
            </div>
            <span>Increase</span>
          </div>

          <div className="login-header">
            <h2>Bienvenido de nuevo</h2>
            <p>Ingresa a tu cuenta para continuar.</p>
          </div>

          <form onSubmit={handleLogin} className="login-form">
            <div className="input-group">
              <label htmlFor="email">Correo electrónico</label>

              <div className="input-wrapper">
                <span className="input-icon">
                  <Mail size={18} strokeWidth={1.75} aria-hidden="true" />
                </span>

                <input
                  id="email"
                  type="email"
                  placeholder="correo@ejemplo.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="input-group">
              <div className="password-label">
                <label htmlFor="password">Contraseña</label>

                <a href="#">¿Olvidaste tu contraseña?</a>
              </div>

              <div className="input-wrapper">
                <span className="input-icon">
                  <Lock size={18} strokeWidth={1.75} aria-hidden="true" />
                </span>

                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Ingresa tu contraseña"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />

                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label="Mostrar contraseña"
                >
                  {showPassword ? (
                    <EyeOff size={18} strokeWidth={1.75} aria-hidden="true" />
                  ) : (
                    <Eye size={18} strokeWidth={1.75} aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            <div className="login-options">
              <label className="remember">
                <input type="checkbox" />
                <span>Recordarme</span>
              </label>
            </div>

            {error && (
              <div className="form-error" role="alert">
                {error}
              </div>
            )}

            <button
              type="submit"
              className="login-button"
              disabled={cargando}
            >
              <span>{cargando ? "Iniciando sesión..." : "Iniciar sesión"}</span>
              <ArrowRight size={18} strokeWidth={1.75} aria-hidden="true" />
            </button>
          </form>

          <p className="register-text">
            ¿Aún no tienes una cuenta?{" "}
            <a href="/registro">Crear cuenta</a>
          </p>
        </div>
      </section>
    </div>
  );
}

export default Login;
