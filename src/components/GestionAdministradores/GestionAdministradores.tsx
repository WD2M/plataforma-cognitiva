import { useCallback, useEffect, useState } from "react";
import {
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  Mail,
  ShieldCheck,
  User,
  UserPlus,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import {
  crearAdministrador,
  listarAdministradores,
  type AdministradorItem,
} from "../../services/authService";
import "./GestionAdministradores.css";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function GestionAdministradores() {
  const { user, esSuperAdmin } = useAuth();

  const [administradores, setAdministradores] = useState<AdministradorItem[]>(
    []
  );
  const [cargandoLista, setCargandoLista] = useState(true);
  const [errorLista, setErrorLista] = useState("");

  const [nombreCompleto, setNombreCompleto] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [mostrarPassword, setMostrarPassword] = useState(false);
  const [mostrarConfirm, setMostrarConfirm] = useState(false);

  const [creando, setCreando] = useState(false);
  const [errorForm, setErrorForm] = useState("");
  const [exitoForm, setExitoForm] = useState("");

  const cargarAdministradores = useCallback(async () => {
    if (!esSuperAdmin) return;
    try {
      setErrorLista("");
      setCargandoLista(true);
      const lista = await listarAdministradores();
      setAdministradores(lista);
    } catch (err) {
      console.error("Error cargando administradores:", err);
      setErrorLista(
        "No fue posible cargar la lista de administradores registrados."
      );
    } finally {
      setCargandoLista(false);
    }
  }, [esSuperAdmin]);

  useEffect(() => {
    cargarAdministradores();
  }, [cargarAdministradores]);

  if (!esSuperAdmin) {
    return null;
  }

  const handleCrearAdmin = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorForm("");
    setExitoForm("");

    const nombreLimpio = nombreCompleto.trim();
    const emailLimpio = email.trim().toLowerCase();

    if (nombreLimpio.length < 3) {
      setErrorForm("Ingresa el nombre completo del nuevo administrador.");
      return;
    }

    if (!EMAIL_REGEX.test(emailLimpio)) {
      setErrorForm("Ingresa un correo electrónico válido.");
      return;
    }

    if (password.length < 6) {
      setErrorForm(
        "La contraseña temporal debe tener al menos 6 caracteres."
      );
      return;
    }

    if (password !== confirmPassword) {
      setErrorForm("Las contraseñas no coinciden.");
      return;
    }

    try {
      setCreando(true);
      const nuevo = await crearAdministrador({
        nombreCompleto: nombreLimpio,
        email: emailLimpio,
        password,
      });

      setNombreCompleto("");
      setEmail("");
      setPassword("");
      setConfirmPassword("");
      setExitoForm(
        `Administrador "${`${nuevo.nombre} ${nuevo.apellido}`.trim()}" (${nuevo.email}) creado correctamente.`
      );

      await cargarAdministradores();
    } catch (err: unknown) {
      console.error("Error creando administrador:", err);
      const code = (err as { code?: string })?.code;

      if (code === "auth/email-already-in-use") {
        setErrorForm(
          "Ya existe una cuenta registrada con ese correo electrónico."
        );
      } else if (code === "auth/invalid-email") {
        setErrorForm("El formato del correo electrónico no es válido.");
      } else if (code === "auth/weak-password") {
        setErrorForm(
          "La contraseña temporal es demasiado débil. Usa al menos 6 caracteres."
        );
      } else if (code === "permission-denied") {
        setErrorForm(
          "No tienes permisos en Firestore para registrar nuevos administradores."
        );
      } else {
        setErrorForm(
          "No fue posible crear el administrador. Intenta nuevamente."
        );
      }
    } finally {
      setCreando(false);
    }
  };

  return (
    <section
      id="gestion-administradores"
      className="perfil-card gestion-admins-card"
    >
      <div className="perfil-card-header">
        <div>
          <div className="gestion-admins-title-row">
            <span className="gestion-admins-badge">
              <ShieldCheck size={15} strokeWidth={2} aria-hidden="true" />
              <span>Exclusivo Superadministrador</span>
            </span>
          </div>
          <h2>Gestión de Administradores</h2>
          <p>
            Crea nuevas cuentas con rol de administrador sin cerrar tu sesión
            actual y consulta los administradores registrados en la plataforma.
          </p>
        </div>
      </div>

      <div className="gestion-admins-grid">
        {/* Formulario de creación */}
        <form
          onSubmit={handleCrearAdmin}
          className="gestion-admins-form"
          noValidate
        >
          <h3>
            <UserPlus size={18} strokeWidth={1.75} aria-hidden="true" />
            <span>Crear nuevo administrador</span>
          </h3>

          <div className="gestion-field">
            <label htmlFor="admin-nombre">Nombre completo</label>
            <div className="gestion-input-wrap">
              <User size={16} strokeWidth={1.75} aria-hidden="true" />
              <input
                id="admin-nombre"
                type="text"
                placeholder="Ej. Laura Gómez"
                value={nombreCompleto}
                onChange={(e) => setNombreCompleto(e.target.value)}
                disabled={creando}
                required
              />
            </div>
          </div>

          <div className="gestion-field">
            <label htmlFor="admin-email">Correo electrónico</label>
            <div className="gestion-input-wrap">
              <Mail size={16} strokeWidth={1.75} aria-hidden="true" />
              <input
                id="admin-email"
                type="email"
                placeholder="admin@increase.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={creando}
                required
              />
            </div>
          </div>

          <div className="gestion-field">
            <label htmlFor="admin-password">Contraseña temporal</label>
            <div className="gestion-input-wrap">
              <Lock size={16} strokeWidth={1.75} aria-hidden="true" />
              <input
                id="admin-password"
                type={mostrarPassword ? "text" : "password"}
                placeholder="Mínimo 6 caracteres"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={creando}
                required
              />
              <button
                type="button"
                className="gestion-password-toggle"
                onClick={() => setMostrarPassword((prev) => !prev)}
                aria-label="Mostrar u ocultar contraseña temporal"
              >
                {mostrarPassword ? (
                  <EyeOff size={16} strokeWidth={1.75} aria-hidden="true" />
                ) : (
                  <Eye size={16} strokeWidth={1.75} aria-hidden="true" />
                )}
              </button>
            </div>
          </div>

          <div className="gestion-field">
            <label htmlFor="admin-confirm">Confirmar contraseña</label>
            <div className="gestion-input-wrap">
              <Lock size={16} strokeWidth={1.75} aria-hidden="true" />
              <input
                id="admin-confirm"
                type={mostrarConfirm ? "text" : "password"}
                placeholder="Repite la contraseña temporal"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                disabled={creando}
                required
              />
              <button
                type="button"
                className="gestion-password-toggle"
                onClick={() => setMostrarConfirm((prev) => !prev)}
                aria-label="Mostrar u ocultar confirmación de contraseña"
              >
                {mostrarConfirm ? (
                  <EyeOff size={16} strokeWidth={1.75} aria-hidden="true" />
                ) : (
                  <Eye size={16} strokeWidth={1.75} aria-hidden="true" />
                )}
              </button>
            </div>
          </div>

          {errorForm && (
            <div className="gestion-alert gestion-alert-error" role="alert">
              {errorForm}
            </div>
          )}

          {exitoForm && (
            <div className="gestion-alert gestion-alert-success" role="status">
              <CheckCircle2 size={17} strokeWidth={2} aria-hidden="true" />
              <span>{exitoForm}</span>
            </div>
          )}

          <button
            type="submit"
            className="gestion-submit-btn"
            disabled={creando}
          >
            <UserPlus size={17} strokeWidth={1.75} aria-hidden="true" />
            <span>
              {creando ? "Creando administrador..." : "Crear administrador"}
            </span>
          </button>
        </form>

        {/* Lista de administradores */}
        <div className="gestion-admins-list-panel">
          <div className="gestion-list-header">
            <h3>Administradores registrados</h3>
            <span className="gestion-count-pill tabular-nums">
              {cargandoLista ? "..." : administradores.length}
            </span>
          </div>

          {errorLista ? (
            <div className="gestion-alert gestion-alert-error" role="alert">
              {errorLista}
            </div>
          ) : cargandoLista ? (
            <div className="admin-empty-state">
              Cargando administradores registrados...
            </div>
          ) : administradores.length === 0 ? (
            <div className="admin-empty-state">
              No hay administradores registrados en Firestore.
            </div>
          ) : (
            <div className="gestion-admins-list">
              {administradores.map((admin) => {
                const nombre = `${admin.nombre} ${admin.apellido}`.trim();
                const inicial =
                  nombre.charAt(0).toUpperCase() ||
                  admin.email.charAt(0).toUpperCase() ||
                  "A";
                const esActual = admin.uid === user?.uid;
                const esItemSuperAdmin = admin.esSuperAdmin === true;

                return (
                  <div key={admin.uid} className="gestion-admin-item">
                    <div className="gestion-admin-avatar">{inicial}</div>
                    <div className="gestion-admin-info">
                      <strong>
                        {nombre || "Administrador"}{" "}
                        {esActual && (
                          <span className="gestion-you-tag">(Tú)</span>
                        )}
                      </strong>
                      <span>{admin.email}</span>
                    </div>
                    <span
                      className={`gestion-role-tag${
                        esItemSuperAdmin ? " superadmin" : ""
                      }`}
                    >
                      {esItemSuperAdmin ? "Superadministrador" : "Administrador"}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

export default GestionAdministradores;
