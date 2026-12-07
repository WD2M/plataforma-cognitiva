import { useRef, useState, type MouseEvent } from "react";
import "./Login.css";
import { Link, useNavigate } from "react-router-dom";
import {
  Activity,
  ArrowRight,
  Compass,
  Eye,
  EyeOff,
  Lock,
  Mail,
  ShieldCheck,
  User,
} from "lucide-react";
import {
  cerrarSesion,
  iniciarSesion,
  obtenerEstadoAccesoUsuario,
} from "../../services/authService";
import { useAuth } from "../../context/AuthContext";
import BrainLogo from "../../components/BrainLogo";
import NeuralStage3D from "../../components/NeuralStage3D";

type TipoAcceso = "usuario" | "administrador";

function Login() {
  const [tipoAcceso, setTipoAcceso] = useState<TipoAcceso>("usuario");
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
  const { setVerificandoAcceso } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [error, setError] = useState("");
  const [cargando, setCargando] = useState(false);

  const handleCambiarTipoAcceso = (nuevoTipo: TipoAcceso) => {
    setTipoAcceso(nuevoTipo);
    setError("");
  };

  const handleLogin = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");

    try {
      setCargando(true);
      setVerificandoAcceso(true);

      const user = await iniciarSesion(email.trim(), password);
      const { existe, rol: rolRaw } = await obtenerEstadoAccesoUsuario(user.uid);

      if (!existe) {
        await cerrarSesion();
        setError("Esta cuenta no existe o fue eliminada del sistema.");
        return;
      }

      const rol = rolRaw?.toLowerCase();

      if (tipoAcceso === "administrador") {
        if (rol !== "administrador") {
          await cerrarSesion();
          setTipoAcceso("usuario");
          setError(
            "Esta cuenta corresponde a un participante. Por favor, ingresa desde la ventana de Usuarios."
          );
          return;
        }
        navigate("/administracion");
        return;
      }

      if (rol === "administrador") {
        await cerrarSesion();
        setTipoAcceso("administrador");
        setError(
          "Esta cuenta tiene privilegios de Administrador. Por favor, ingresa desde el acceso de Administradores."
        );
        return;
      }

      navigate("/");
    } catch (error: unknown) {
      console.error(error);
      const code = (error as { code?: string })?.code;

      if (
        code === "auth/invalid-credential" ||
        code === "auth/user-not-found" ||
        code === "auth/wrong-password"
      ) {
        setError("Correo o contraseña incorrectos.");
      } else if (code === "auth/too-many-requests") {
        setError("Demasiados intentos fallidos. Intenta nuevamente más tarde.");
      } else {
        setError("No fue posible iniciar sesión.");
      }
    } finally {
      setVerificandoAcceso(false);
      setCargando(false);
    }
  };

  const esModoAdmin = tipoAcceso === "administrador";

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
          <span className="welcome-tag">
            {esModoAdmin ? "ACCESO DE SUPERVISIÓN" : "PLATAFORMA INTERACTIVA"}
          </span>

          <h1>
            Explora.
            <br />
            Aprende.
            <br />
            <span>Descubre.</span>
          </h1>

          <p>
            {esModoAdmin
              ? "Portal administrativo para la gestión de escenarios cognitivos, monitoreo de participantes y administración de la plataforma."
              : "Plataforma web de escenarios interactivos para la exploración y el entrenamiento de procesos cognitivos."}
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

        <div className="info-footer">© 2026 Increase</div>
      </section>

      {/* Panel derecho */}
      <section className="login-form-section">
        <div className={`login-container${esModoAdmin ? " admin-mode" : ""}`}>
          <div className="mobile-logo">
            <div className="brand-icon">
              <BrainLogo width={32} height={32} />
            </div>
            <span>Increase</span>
          </div>

          <div className="login-header">
            {esModoAdmin && (
              <span className="admin-badge">
                <ShieldCheck size={14} strokeWidth={2} aria-hidden="true" />
                <span>Acceso Administrativo</span>
              </span>
            )}
            <h2>
              {esModoAdmin ? "Portal de Administración" : "Bienvenido de nuevo"}
            </h2>
            <p>
              {esModoAdmin
                ? "Panel de control, monitoreo y gestión de la plataforma"
                : "Ingresa a tu cuenta para continuar."}
            </p>
          </div>

          {/* Selector de tipo de acceso */}
          <div
            className="role-switcher"
            role="tablist"
            aria-label="Tipo de acceso"
          >
            <button
              type="button"
              role="tab"
              aria-selected={tipoAcceso === "usuario"}
              className={`role-switcher-btn${
                tipoAcceso === "usuario" ? " active" : ""
              }`}
              onClick={() => handleCambiarTipoAcceso("usuario")}
            >
              <User size={16} strokeWidth={1.75} aria-hidden="true" />
              <span>Usuarios</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={tipoAcceso === "administrador"}
              className={`role-switcher-btn${
                tipoAcceso === "administrador" ? " active" : ""
              }`}
              onClick={() => handleCambiarTipoAcceso("administrador")}
            >
              <ShieldCheck size={16} strokeWidth={1.75} aria-hidden="true" />
              <span>Administradores</span>
            </button>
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

                <Link to="/recuperar-contrasena">
                  ¿Olvidaste tu contraseña?
                </Link>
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
              <span>
                {cargando
                  ? "Verificando acceso..."
                  : esModoAdmin
                  ? "Ingresar al panel admin"
                  : "Iniciar sesión"}
              </span>
              <ArrowRight size={18} strokeWidth={1.75} aria-hidden="true" />
            </button>
          </form>

          {esModoAdmin ? (
            <p className="register-text admin-access-note">
              Acceso exclusivo para personal administrador autorizado.
            </p>
          ) : (
            <p className="register-text">
              ¿Aún no tienes una cuenta?{" "}
              <Link to="/registro">Crear cuenta</Link>
            </p>
          )}
        </div>
      </section>
    </div>
  );
}

export default Login;
