import { useRef, useState, type MouseEvent } from "react";
import "./Registro.css";

import { useNavigate } from "react-router-dom";
import {
  Activity,
  ArrowRight,
  Check,
  Compass,
  Eye,
  EyeOff,
  IdCard,
  Lock,
  Mail,
} from "lucide-react";
import { registrarUsuario } from "../../services/authService";
import BrainLogo from "../../components/BrainLogo";
import NeuralStage3D from "../../components/NeuralStage3D";

function Registro() {
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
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
  const [nombre, setNombre] = useState("");
  const [apellido, setApellido] = useState("");
  const [documento, setDocumento] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [error, setError] = useState("");
  const [cargando, setCargando] = useState(false);

  const handleRegistro = async (
    e: React.FormEvent<HTMLFormElement>
  ) => {
    e.preventDefault();

    setError("");

    const nombreLimpio = nombre.trim();
    const apellidoLimpio = apellido.trim();
    const documentoLimpio = documento.trim();
    const emailLimpio = email.trim();

    if (!nombreLimpio || !apellidoLimpio || !documentoLimpio) {
      setError("Nombre, apellido y número de documento son obligatorios.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Las contraseñas no coinciden.");
      return;
    }

    if (password.length < 8) {
      setError("La contraseña debe tener al menos 8 caracteres.");
      return;
    }

    try {
      setCargando(true);

      await registrarUsuario(
        nombreLimpio,
        apellidoLimpio,
        emailLimpio,
        password,
        documentoLimpio
      );

      navigate("/");
    } catch (error: any) {
      console.error(error);

      if (error.code === "auth/email-already-in-use") {
        setError("Este correo ya está registrado.");
      } else if (error.code === "auth/invalid-email") {
        setError("El correo electrónico no es válido.");
      } else if (error.code === "auth/weak-password") {
        setError("La contraseña es demasiado débil.");
      } else {
        setError("No fue posible crear la cuenta.");
      }
    } finally {
      setCargando(false);
    }
  };

  return (
    <div className="register-page">
      {/* =====================================
          PANEL IZQUIERDO
      ====================================== */}

      <section
        className="register-info"
        onMouseMove={handleInfoMouseMove}
        onMouseLeave={handleInfoMouseLeave}
      >
        <NeuralStage3D
          pointerRef={pointerRef}
          className="register-neural-stage"
          theme="light"
        />

        <div className="register-brand">
          <div className="register-brand-icon">
            <BrainLogo width={34} height={34} variant="white" />
          </div>
          <span>Increase</span>
        </div>

        <div className="register-info-content">
          <span className="register-tag">CREA TU CUENTA</span>

          <h1>
            Comienza tu
            <br />
            <span>experiencia.</span>
          </h1>

          <p>
            Crea tu cuenta para acceder a los escenarios interactivos,
            realizar actividades y consultar tu progreso.
          </p>

          <div className="register-features">
            <div className="register-feature">
              <div className="register-feature-icon">
                <Check size={18} strokeWidth={1.75} aria-hidden="true" />
              </div>

              <div>
                <strong>Acceso personalizado</strong>
                <span>Guarda tus actividades y resultados.</span>
              </div>
            </div>

            <div className="register-feature">
              <div className="register-feature-icon">
                <Compass size={18} strokeWidth={1.75} aria-hidden="true" />
              </div>

              <div>
                <strong>Escenarios interactivos</strong>
                <span>Explora diferentes actividades de evaluación.</span>
              </div>
            </div>

            <div className="register-feature">
              <div className="register-feature-icon">
                <Activity size={18} strokeWidth={1.75} aria-hidden="true" />
              </div>

              <div>
                <strong>Seguimiento</strong>
                <span>Consulta tu progreso a través de la plataforma.</span>
              </div>
            </div>
          </div>
        </div>

        <div className="register-info-footer">© 2026 Increase</div>
      </section>

      {/* =====================================
          FORMULARIO
      ====================================== */}

      <section className="register-form-section">
        <div className="register-container">
          {/* Logo para móvil */}
          <div className="register-mobile-logo">
            <div className="register-brand-icon">
              <BrainLogo width={32} height={32} />
            </div>

            <span>Increase</span>
          </div>

          {/* Encabezado */}
          <div className="register-header">
            <h2>Crear una cuenta</h2>

            <p>Completa tus datos para comenzar.</p>
          </div>

          <form onSubmit={handleRegistro} className="register-form">
            {/* Nombre y Apellido */}
            <div className="register-row">
              <div className="register-input-group">
                <label htmlFor="firstName">Nombre</label>

                <input
                  id="firstName"
                  type="text"
                  placeholder="Tu nombre"
                  value={nombre}
                  onChange={(e) => setNombre(e.target.value)}
                  required
                />
              </div>

              <div className="register-input-group">
                <label htmlFor="lastName">Apellido</label>

                <input
                  id="lastName"
                  type="text"
                  placeholder="Tu apellido"
                  value={apellido}
                  onChange={(e) => setApellido(e.target.value)}
                  required
                />
              </div>
            </div>

            {/* Número de documento */}
            <div className="register-input-group">
              <label htmlFor="documento">Número de documento</label>

              <div className="register-input-wrapper">
                <span className="register-input-icon">
                  <IdCard size={18} strokeWidth={1.75} aria-hidden="true" />
                </span>

                <input
                  id="documento"
                  type="text"
                  placeholder="Ej. 1002345678"
                  value={documento}
                  onChange={(e) => setDocumento(e.target.value)}
                  required
                />
              </div>
            </div>

            {/* Correo */}
            <div className="register-input-group">
              <label htmlFor="email">Correo electrónico</label>

              <div className="register-input-wrapper">
                <span className="register-input-icon">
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

            {/* Contraseña */}
            <div className="register-input-group">
              <label htmlFor="password">Contraseña</label>

              <div className="register-input-wrapper">
                <span className="register-input-icon">
                  <Lock size={18} strokeWidth={1.75} aria-hidden="true" />
                </span>

                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Crea una contraseña"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />

                <button
                  type="button"
                  className="register-password-toggle"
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

              <span className="register-hint">
                Usa al menos 8 caracteres.
              </span>
            </div>

            {/* Confirmar contraseña */}
            <div className="register-input-group">
              <label htmlFor="confirmPassword">Confirmar contraseña</label>

              <div className="register-input-wrapper">
                <span className="register-input-icon">
                  <Lock size={18} strokeWidth={1.75} aria-hidden="true" />
                </span>

                <input
                  id="confirmPassword"
                  type={showConfirmPassword ? "text" : "password"}
                  placeholder="Repite tu contraseña"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                />

                <button
                  type="button"
                  className="register-password-toggle"
                  onClick={() =>
                    setShowConfirmPassword(!showConfirmPassword)
                  }
                  aria-label="Mostrar confirmación de contraseña"
                >
                  {showConfirmPassword ? (
                    <EyeOff size={18} strokeWidth={1.75} aria-hidden="true" />
                  ) : (
                    <Eye size={18} strokeWidth={1.75} aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            {/* Términos */}
            <label className="register-terms">
              <input type="checkbox" required />

              <span>
                Acepto los <a href="#">términos y condiciones</a> de uso de la
                plataforma.
              </span>
            </label>

            {/* Política de tratamiento de datos (Ley 1581 de 2012) */}
            <label className="register-terms">
              <input type="checkbox" required />

              <span>
                Autorizo el tratamiento de mis datos personales y registros
                cognitivos con fines académicos y de investigación, conforme a
                la Ley 1581 de 2012.
              </span>
            </label>

            {error && (
              <div className="form-error" role="alert">
                {error}
              </div>
            )}

            {/* Botón */}
            <button
              type="submit"
              className="register-button"
              disabled={cargando}
            >
              <span>{cargando ? "Creando cuenta..." : "Crear cuenta"}</span>
              <ArrowRight size={18} strokeWidth={1.75} aria-hidden="true" />
            </button>
          </form>

          {/* Login */}
          <p className="register-login">
            ¿Ya tienes una cuenta? <a href="/login">Iniciar sesión</a>
          </p>
        </div>
      </section>
    </div>
  );
}

export default Registro;
