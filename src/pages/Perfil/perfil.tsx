import { useEffect, useState } from "react";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Clock,
  Percent,
  Plus,
  Search,
  Users,
  X,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import Navbar from "../../components/Navbar/Navbar";
import GestionAdministradores from "../../components/GestionAdministradores/GestionAdministradores";
import { cerrarSesion } from "../../services/authService";
import { useNavigate } from "react-router-dom";
import {
  obtenerResultadosUsuario,
  obtenerDiagnosticoPacientes,
  coincideBusquedaPaciente,
  type RegistroResultado,
  type PacienteMonitoreo,
} from "../../services/resultadosService";
import { doc, updateDoc, type Timestamp } from "firebase/firestore";
import { db } from "../../firebase/config";

import "./perfil.css";

interface PerfilProps {
  vista?: "perfil" | "pacientes";
}

function formatearFecha(fecha: unknown): string {
  if (!fecha) return "—";
  try {
    const timestamp = fecha as Timestamp;
    const date = timestamp.toDate
      ? timestamp.toDate()
      : new Date(fecha as string | number);
    return date.toLocaleDateString("es-ES", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "—";
  }
}

function Perfil({ vista = "perfil" }: PerfilProps) {
  const { user, perfil, esSuperAdmin, loading: authLoading } = useAuth();
  const navigate = useNavigate();

  const esAdmin = perfil?.rol?.toLowerCase() === "administrador";
  const mostrarMonitoreo = esAdmin && vista === "pacientes";
  const mostrarCuenta = !esAdmin || vista === "perfil";

  // Estados edición de perfil personal
  const [editando, setEditando] = useState(false);
  const [nombreEdit, setNombreEdit] = useState("");
  const [apellidoEdit, setApellidoEdit] = useState("");
  const [documentoEdit, setDocumentoEdit] = useState("");
  const [guardandoPerfil, setGuardandoPerfil] = useState(false);
  const [errorPerfil, setErrorPerfil] = useState("");

  // Estados para Participante
  const [resultados, setResultados] = useState<RegistroResultado[]>([]);
  const [cargandoResultados, setCargandoResultados] = useState(true);

  // Estados para Administrador (Monitoreo de pacientes)
  const [pacientes, setPacientes] = useState<PacienteMonitoreo[]>([]);
  const [cargandoPacientes, setCargandoPacientes] = useState(true);
  const [busqueda, setBusqueda] = useState("");
  const [errorPermisos, setErrorPermisos] = useState(false);
  const [pacienteSeleccionado, setPacienteSeleccionado] =
    useState<PacienteMonitoreo | null>(null);
  const [resultadoExpandidoId, setResultadoExpandidoId] = useState<
    string | null
  >(null);

  useEffect(() => {
    if (perfil) {
      setNombreEdit(perfil.nombre || "");
      setApellidoEdit(perfil.apellido || "");
      setDocumentoEdit(perfil.documento || "");
    }
  }, [perfil]);

  useEffect(() => {
    if (authLoading) return;

    let activo = true;

    async function cargar() {
      if (!user || !perfil) {
        setCargandoResultados(false);
        setCargandoPacientes(false);
        return;
      }

      if (esAdmin) {
        if (vista !== "pacientes") {
          setCargandoPacientes(false);
          setCargandoResultados(false);
          return;
        }
        try {
          setCargandoPacientes(true);
          const diagnostico = await obtenerDiagnosticoPacientes();
          if (activo) {
            setPacientes(diagnostico.pacientes);
            setErrorPermisos(
              diagnostico.errorPermisosUsuarios ||
                diagnostico.errorPermisosCaracterizaciones
            );
          }
        } catch (err) {
          console.error("Error cargando pacientes para monitoreo:", err);
        } finally {
          if (activo) {
            setCargandoPacientes(false);
            setCargandoResultados(false);
          }
        }
      } else {
        try {
          setCargandoResultados(true);
          const datos = await obtenerResultadosUsuario(user.uid);
          if (activo) {
            setResultados(datos);
          }
        } catch (err) {
          console.error("Error cargando resultados del perfil:", err);
        } finally {
          if (activo) {
            setCargandoResultados(false);
            setCargandoPacientes(false);
          }
        }
      }
    }

    cargar();

    return () => {
      activo = false;
    };
  }, [authLoading, user, perfil, esAdmin, vista]);

  const handleGuardarDatosPersonales = async () => {
    if (!user) return;
    const nombreLimpio = nombreEdit.trim();
    const apellidoLimpio = apellidoEdit.trim();
    const documentoLimpio = documentoEdit.trim();

    if (!nombreLimpio || !apellidoLimpio) {
      setErrorPerfil("El nombre y el apellido no pueden estar vacíos.");
      return;
    }

    try {
      setErrorPerfil("");
      setGuardandoPerfil(true);
      await updateDoc(doc(db, "users", user.uid), {
        nombre: nombreLimpio,
        apellido: apellidoLimpio,
        documento: documentoLimpio,
      });
      setEditando(false);
      window.location.reload();
    } catch (error) {
      console.error("Error actualizando perfil:", error);
      setErrorPerfil("No fue posible guardar los cambios. Intenta nuevamente.");
    } finally {
      setGuardandoPerfil(false);
    }
  };

  // Cálculos dinámicos para Participante
  const totalEscenarios = resultados.length;
  const promedioPuntuacion =
    totalEscenarios > 0
      ? Math.round(
          resultados.reduce((acc, r) => acc + (r.puntuacion || 0), 0) /
            totalEscenarios
        )
      : null;

  const ultimaActividad =
    totalEscenarios > 0 ? formatearFecha(resultados[0].creadoEn) : "—";

  // Cálculos dinámicos para Administrador: mostramos todos los usuarios registrados (priorizando los que tienen partidas)
  const soloParticipantes = pacientes;
  const totalPacientesMonitoreados = soloParticipantes.length;
  const totalEvaluacionesGlobal = pacientes.reduce(
    (acc, p) => acc + p.totalPartidas,
    0
  );
  const pacientesConEvaluaciones = pacientes.filter((p) => p.totalPartidas > 0);
  const promedioGlobalDesempeno =
    pacientesConEvaluaciones.length > 0
      ? Math.round(
          pacientesConEvaluaciones.reduce(
            (acc, p) => acc + p.promedioDesempeno,
            0
          ) / pacientesConEvaluaciones.length
        )
      : null;

  // Historial global de todas las evaluaciones para el administrador
  const historialGlobalResultados = pacientes
    .flatMap((p) =>
      p.resultados.map((r) => ({
        ...r,
        pacienteNombre: p.nombreCompleto,
        pacienteDocumento: p.documento,
        pacienteUid: p.uid,
      }))
    )
    .sort((a, b) => {
      const fA = (a.creadoEn as Timestamp)?.toMillis?.() || 0;
      const fB = (b.creadoEn as Timestamp)?.toMillis?.() || 0;
      return fB - fA;
    });

  // Filtrado inteligente por barra de búsqueda (por nombre, apellido, documento o correo)
  const pacientesFiltrados = soloParticipantes.filter((p) =>
    coincideBusquedaPaciente(p, busqueda)
  );

  const nombreCompleto = perfil
    ? `${perfil.nombre} ${perfil.apellido}`
    : "Cargando...";

  const inicial = perfil?.nombre
    ? perfil.nombre.charAt(0).toUpperCase()
    : "U";

  const handleCerrarSesion = async () => {
    try {
      await cerrarSesion();
      navigate("/login");
    } catch (error) {
      console.error("Error cerrando sesión:", error);
    }
  };

  return (
    <div className="perfil-page">
      {/* NAVBAR */}
      <Navbar
        brandTo={esAdmin ? "/administracion" : "/"}
        subtitle={
          esAdmin
            ? "Panel de Supervisión Clínica"
            : "Plataforma Cognitiva Increase"
        }
      />

      {/* CONTENIDO */}
      <main className="perfil-container">
        <div className="perfil-heading">
          <div>
            <span className="perfil-eyebrow">
              {mostrarMonitoreo
                ? "SUPERVISIÓN CLÍNICA · MONITOREO"
                : esAdmin
                ? "CUENTA DE ADMINISTRADOR · SUPERVISIÓN"
                : "MI CUENTA"}
            </span>

            <h1>
              {mostrarMonitoreo
                ? "Monitoreo de Pacientes"
                : esAdmin
                ? "Perfil del Administrador"
                : "Mi perfil"}
            </h1>

            <p>
              {mostrarMonitoreo
                ? "Monitorea el progreso clínico de los participantes, busca pacientes por nombre o documento y consulta el detalle de cada evaluación."
                : esAdmin
                ? "Credenciales e información personal de tu cuenta de administrador."
                : "Consulta y administra tu información personal."}
            </p>
          </div>
        </div>

        {mostrarCuenta && (
          <>
            {/* TARJETA PRINCIPAL */}
            <section className="perfil-card perfil-main-card">
              <div className="perfil-user-header perfil-user-header-spread">
                <div className="perfil-user-identity">
                  <div className="perfil-avatar">{inicial}</div>

                  <div className="perfil-user-name">
                    <h2>{nombreCompleto}</h2>

                    <span className="perfil-role">
                      {esAdmin
                        ? "Administrador / Investigador"
                        : perfil?.rol || "Participante"}
                    </span>

                    <p>{user?.email}</p>
                  </div>
                </div>

                {esAdmin && (
                  <div className="perfil-header-actions">
                    <button
                      className="perfil-secondary-button"
                      onClick={() => navigate("/administracion")}
                    >
                      <span>Ir al Dashboard Administrativo</span>
                      <ArrowRight size={15} strokeWidth={1.75} aria-hidden="true" />
                    </button>
                  </div>
                )}
              </div>
            </section>

            {/* INFORMACIÓN PERSONAL */}
            <section className="perfil-card">
              <div className="perfil-card-header">
                <div>
                  <h2>Información de la cuenta</h2>
                  <p>
                    {esAdmin
                      ? "Credenciales e identificación del administrador."
                      : "Información asociada a tu cuenta."}
                  </p>
                </div>

                <div className="perfil-edit-actions">
                  {editando && (
                    <button
                      className="perfil-save-button"
                      onClick={handleGuardarDatosPersonales}
                      disabled={guardandoPerfil}
                    >
                      {guardandoPerfil ? "Guardando..." : "Guardar cambios"}
                    </button>
                  )}
                  <button
                    className="perfil-edit-button"
                    onClick={() => {
                      setErrorPerfil("");
                      setEditando(!editando);
                    }}
                  >
                    {editando ? "Cancelar" : "Editar"}
                  </button>
                </div>
              </div>

              {errorPerfil && (
                <div className="form-error perfil-form-error" role="alert">
                  {errorPerfil}
                </div>
              )}

              <div className="perfil-info-grid">
                <div className="perfil-field">
                  <label>Nombre</label>
                  {editando ? (
                    <input
                      className="perfil-input-edit"
                      value={nombreEdit}
                      onChange={(e) => setNombreEdit(e.target.value)}
                    />
                  ) : (
                    <div className="perfil-field-value">
                      {perfil?.nombre || "—"}
                    </div>
                  )}
                </div>

                <div className="perfil-field">
                  <label>Apellido</label>
                  {editando ? (
                    <input
                      className="perfil-input-edit"
                      value={apellidoEdit}
                      onChange={(e) => setApellidoEdit(e.target.value)}
                    />
                  ) : (
                    <div className="perfil-field-value">
                      {perfil?.apellido || "—"}
                    </div>
                  )}
                </div>

                <div className="perfil-field">
                  <label>Número de documento</label>
                  {editando ? (
                    <input
                      className="perfil-input-edit"
                      placeholder="Ej. 1002345678"
                      value={documentoEdit}
                      onChange={(e) => setDocumentoEdit(e.target.value)}
                    />
                  ) : (
                    <div className="perfil-field-value">
                      {perfil?.documento || "Sin registrar"}
                    </div>
                  )}
                </div>

                <div className="perfil-field">
                  <label>Correo electrónico</label>
                  <div className="perfil-field-value">
                    {user?.email || perfil?.email || "—"}
                  </div>
                </div>
              </div>
            </section>
          </>
        )}

        {/* =========================================================
            VISTA EXCLUSIVA DEL ADMINISTRADOR: MONITOREO Y BÚSQUEDA
        ========================================================== */}
        {mostrarMonitoreo ? (
          <>
            {/* ÍNDICES GLOBALES DE SUPERVISIÓN */}
            <section className="perfil-card">
              <div className="perfil-card-header">
                <div>
                  <h2>Índices globales de monitoreo</h2>
                  <p>
                    Indicadores consolidados de los pacientes y evaluaciones en
                    la plataforma.
                  </p>
                </div>

                <button
                  className="perfil-secondary-button"
                  onClick={() => navigate("/administracion/nuevo-escenario")}
                >
                  <Plus size={15} strokeWidth={2} aria-hidden="true" />
                  <span>Crear escenario</span>
                </button>
              </div>

              <div className="perfil-stats">
                <div className="perfil-stat">
                  <span className="perfil-stat-icon">
                    <Users size={18} strokeWidth={1.75} aria-hidden="true" />
                  </span>
                  <div>
                    <strong className="tabular-nums">
                      {cargandoPacientes ? "..." : totalPacientesMonitoreados}
                    </strong>
                    <span>Pacientes registrados</span>
                  </div>
                </div>

                <div className="perfil-stat">
                  <span className="perfil-stat-icon">
                    <Activity size={18} strokeWidth={1.75} aria-hidden="true" />
                  </span>
                  <div>
                    <strong className="tabular-nums">
                      {cargandoPacientes ? "..." : totalEvaluacionesGlobal}
                    </strong>
                    <span>Evaluaciones registradas</span>
                  </div>
                </div>

                <div className="perfil-stat">
                  <span className="perfil-stat-icon">
                    <Percent size={18} strokeWidth={1.75} aria-hidden="true" />
                  </span>
                  <div>
                    <strong className="tabular-nums">
                      {cargandoPacientes
                        ? "..."
                        : promedioGlobalDesempeno !== null
                        ? `${promedioGlobalDesempeno}%`
                        : "—"}
                    </strong>
                    <span>Índice promedio global</span>
                  </div>
                </div>
              </div>
            </section>

            {/* BUSCADOR DE PACIENTES POR NOMBRE O NÚMERO DE DOCUMENTO */}
            <section className="perfil-card">
              <div className="perfil-card-header">
                <div>
                  <h2>Directorio y buscador de pacientes</h2>
                  <p>
                    Busca un paciente por su nombre completo o número de
                    documento para inspeccionar su expediente e historial
                    detallado.
                  </p>
                </div>
              </div>

              {/* Alerta si las reglas de Firestore están bloqueando la lectura de la colección de usuarios */}
              {errorPermisos && (
                <div className="admin-permission-alert" role="alert">
                  <div className="admin-alert-header">
                    <span className="admin-alert-icon">
                      <AlertTriangle size={20} strokeWidth={1.75} aria-hidden="true" />
                    </span>
                    <div className="admin-alert-body">
                      <strong>Restricción de permisos en Firestore</strong>
                      <p>
                        Tu cuenta no tiene permisos suficientes para consultar la lista completa de usuarios y caracterizaciones. Solo se muestran los registros disponibles para tu sesión. Contacta al administrador del proyecto si necesitas acceso ampliado.
                      </p>
                    </div>
                  </div>
                </div>
              )}

              <div className="admin-search-wrapper">
                <form
                  className="admin-search-bar"
                  onSubmit={(e) => {
                    e.preventDefault();
                  }}
                >
                  <span className="admin-search-icon" aria-hidden="true">
                    <Search size={17} strokeWidth={1.75} />
                  </span>
                  <input
                    type="text"
                    placeholder="Buscar paciente por nombre, apellido o número de documento (C.C. / T.I.)..."
                    value={busqueda}
                    onChange={(e) => setBusqueda(e.target.value)}
                  />
                  {busqueda && (
                    <button
                      type="button"
                      className="admin-search-clear"
                      onClick={() => setBusqueda("")}
                    >
                      Limpiar
                    </button>
                  )}
                  <button
                    type="submit"
                    className="admin-search-btn"
                  >
                    Buscar
                  </button>
                </form>

                <div className="admin-search-feedback">
                  {busqueda.trim() ? (
                    <span>
                      Resultados para "<strong>{busqueda.trim()}</strong>":{" "}
                      <strong>{pacientesFiltrados.length}</strong> paciente(s) encontrado(s) de{" "}
                      {soloParticipantes.length} en total.
                    </span>
                  ) : (
                    <span>
                      Directorio completo: <strong>{soloParticipantes.length}</strong> paciente(s) registrado(s).
                    </span>
                  )}
                </div>
              </div>

              {cargandoPacientes ? (
                <div className="admin-empty-state">
                  Cargando directorio de pacientes...
                </div>
              ) : pacientesFiltrados.length === 0 ? (
                <div className="admin-empty-state">
                  <p>
                    No se encontraron pacientes que coincidan con "
                    <strong>{busqueda}</strong>".
                  </p>
                  <button
                    type="button"
                    className="admin-search-clear admin-empty-reset"
                    onClick={() => setBusqueda("")}
                  >
                    Restablecer y ver todos los pacientes
                  </button>
                </div>
              ) : (
                <div className="admin-patients-list">
                  {pacientesFiltrados.map((paciente) => {
                    const activoSeleccion =
                      pacienteSeleccionado?.uid === paciente.uid;
                    return (
                      <div
                        key={paciente.uid}
                        className={`admin-patient-item ${
                          activoSeleccion ? "selected" : ""
                        }`}
                      >
                        <div className="admin-patient-main">
                          <div className="admin-patient-avatar">
                            {paciente.nombreCompleto.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <div className="admin-patient-title">
                              <strong>{paciente.nombreCompleto}</strong>
                              <span className="admin-doc-badge">
                                Doc: {paciente.documento}
                              </span>
                            </div>
                            <span className="admin-patient-sub">
                              {paciente.email} ·{" "}
                              {paciente.edad
                                ? `${paciente.edad} años`
                                : "Edad s/r"}{" "}
                              · {paciente.ciudad || "Ciudad s/r"}
                            </span>
                          </div>
                        </div>

                        <div className="admin-patient-metrics">
                          <div>
                            <strong className="tabular-nums">{paciente.totalPartidas}</strong>
                            <span>Partidas</span>
                          </div>
                          <div>
                            <strong className="tabular-nums admin-metric-accent">
                              {paciente.totalPartidas > 0
                                ? `${paciente.promedioDesempeno}%`
                                : "—"}
                            </strong>
                            <span>Promedio</span>
                          </div>
                          <button
                            className="perfil-secondary-button"
                            onClick={() => {
                              setPacienteSeleccionado(
                                activoSeleccion ? null : paciente
                              );
                              setResultadoExpandidoId(null);
                            }}
                          >
                            {activoSeleccion
                              ? "Cerrar expediente"
                              : "Ver resultados"}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {/* EXPEDIENTE DETALLADO DEL PACIENTE SELECCIONADO */}
            {pacienteSeleccionado && (
              <section className="perfil-card admin-expediente-card">
                <div className="perfil-card-header">
                  <div>
                    <span className="perfil-eyebrow">
                      EXPEDIENTE DEL PACIENTE
                    </span>
                    <h2 className="admin-expediente-title">
                      {pacienteSeleccionado.nombreCompleto}
                    </h2>
                    <p>
                      Documento:{" "}
                      <strong>{pacienteSeleccionado.documento}</strong> ·
                      Correo: {pacienteSeleccionado.email}
                    </p>
                  </div>

                  <button
                    className="perfil-edit-button perfil-icon-button"
                    onClick={() => setPacienteSeleccionado(null)}
                  >
                    <X size={15} strokeWidth={1.75} aria-hidden="true" />
                    <span>Cerrar detalle</span>
                  </button>
                </div>

                {/* Datos de caracterización del paciente */}
                <div className="admin-patient-profile-summary">
                  <div className="summary-pill">
                    <span>Edad</span>
                    <strong>
                      {pacienteSeleccionado.edad
                        ? `${pacienteSeleccionado.edad} años`
                        : "No registrada"}
                    </strong>
                  </div>
                  <div className="summary-pill">
                    <span>Género</span>
                    <strong>
                      {pacienteSeleccionado.genero || "No registrado"}
                    </strong>
                  </div>
                  <div className="summary-pill">
                    <span>Escolaridad</span>
                    <strong>
                      {pacienteSeleccionado.escolaridad || "No registrada"}
                    </strong>
                  </div>
                  <div className="summary-pill">
                    <span>Ocupación</span>
                    <strong>
                      {pacienteSeleccionado.ocupacionActual || "No registrada"}
                    </strong>
                  </div>
                  <div className="summary-pill">
                    <span>Aciertos / Fallos totales</span>
                    <strong className="tabular-nums">
                      {pacienteSeleccionado.aciertosAcumulados} /{" "}
                      {pacienteSeleccionado.fallosAcumulados}
                    </strong>
                  </div>
                  <div className="summary-pill">
                    <span>Desempeño general</span>
                    <strong className="tabular-nums admin-metric-accent">
                      {pacienteSeleccionado.totalPartidas > 0
                        ? `${pacienteSeleccionado.promedioDesempeno}%`
                        : "Sin evaluar"}
                    </strong>
                  </div>
                </div>

                {/* Historial de partidas del paciente con desglose por niveles */}
                <h3 className="admin-expediente-subtitle">
                  Historial de evaluaciones del paciente (
                  <span className="tabular-nums">
                    {pacienteSeleccionado.resultados.length}
                  </span>
                  )
                </h3>

                {pacienteSeleccionado.resultados.length === 0 ? (
                  <div className="admin-empty-state">
                    Este paciente aún no ha completado ningún escenario
                    cognitivo.
                  </div>
                ) : (
                  <div className="admin-results-detail-list">
                    {pacienteSeleccionado.resultados.map((res, idx) => {
                      const expandido = resultadoExpandidoId === res.id;
                      const d = res.datosUnity;
                      return (
                        <div key={res.id || idx} className="admin-result-item">
                          <div className="admin-result-row">
                            <div>
                              <strong className="admin-result-title">
                                {res.escenarioTitulo || "Memoria visual"}
                              </strong>
                              <span className="admin-result-meta">
                                {formatearFecha(res.creadoEn)} · Categoría:{" "}
                                {res.categoria}
                              </span>
                            </div>

                            <div className="admin-result-Right">
                              <div className="admin-result-score-col">
                                <strong className="admin-result-score tabular-nums">
                                  {res.puntuacion}%
                                </strong>
                                <span className="admin-result-counts tabular-nums">
                                  {res.aciertosTotales} aciertos ·{" "}
                                  {res.fallosTotales} fallos
                                </span>
                              </div>

                              <button
                                className="perfil-edit-button perfil-icon-button"
                                onClick={() =>
                                  setResultadoExpandidoId(
                                    expandido ? null : res.id || String(idx)
                                  )
                                }
                              >
                                <span>
                                  {expandido ? "Ocultar niveles" : "Ver desglose"}
                                </span>
                                {expandido ? (
                                  <ChevronUp size={15} strokeWidth={1.75} aria-hidden="true" />
                                ) : (
                                  <ChevronDown size={15} strokeWidth={1.75} aria-hidden="true" />
                                )}
                              </button>
                            </div>
                          </div>

                          {expandido && d && (
                            <div className="admin-level-breakdown">
                              <div className="level-box">
                                <span>Nivel Tutorial</span>
                                <strong>
                                  {d.aciertosNivelTutorial || 0} aciertos /{" "}
                                  {d.fallosNivelTutorial || 0} fallos
                                </strong>
                                <small>
                                  Intentos: {d.intentosNivelTutorial || 0}
                                </small>
                              </div>
                              <div className="level-box">
                                <span>Nivel 1</span>
                                <strong>
                                  {d.aciertosNivel1 || 0} aciertos /{" "}
                                  {d.fallosNivel1 || 0} fallos
                                </strong>
                                <small>Intentos: {d.intentosNivel1 || 0}</small>
                              </div>
                              <div className="level-box">
                                <span>Nivel 2</span>
                                <strong>
                                  {d.aciertosNivel2 || 0} aciertos /{" "}
                                  {d.fallosNivel2 || 0} fallos
                                </strong>
                                <small>Intentos: {d.intentosNivel2 || 0}</small>
                              </div>
                              <div className="level-box">
                                <span>Nivel 3</span>
                                <strong>
                                  {d.aciertosNivel3 || 0} aciertos /{" "}
                                  {d.fallosNivel3 || 0} fallos
                                </strong>
                                <small>Intentos: {d.intentosNivel3 || 0}</small>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            )}

            {/* HISTORIAL DE REGISTROS DE SUPERVISIÓN DEL ADMINISTRADOR */}
            <section className="perfil-card">
              <div className="perfil-card-header">
                <div>
                  <h2>Historial general de evaluaciones supervisadas</h2>
                  <p>
                    Registro cronológico de todas las pruebas completadas por
                    los pacientes en la plataforma.
                  </p>
                </div>
              </div>

              {historialGlobalResultados.length === 0 ? (
                <div className="admin-empty-state">
                  Aún no hay evaluaciones registradas en la plataforma.
                </div>
              ) : (
                <div className="admin-global-history">
                  {historialGlobalResultados.slice(0, 8).map((item, idx) => (
                    <div
                      key={item.id || idx}
                      className="admin-global-history-row"
                    >
                      <div>
                        <strong className="admin-global-history-name">
                          {item.pacienteNombre}{" "}
                          <span className="admin-global-history-doc">
                            (Doc: {item.pacienteDocumento})
                          </span>
                        </strong>
                        <span className="admin-global-history-meta">
                          {item.escenarioTitulo} · {formatearFecha(item.creadoEn)}
                        </span>
                      </div>

                      <div className="admin-global-history-right">
                        <div className="admin-result-score-col">
                          <strong className="admin-global-history-score tabular-nums">
                            {item.puntuacion}%
                          </strong>
                          <span className="admin-global-history-counts tabular-nums">
                            {item.aciertosTotales} aciertos /{" "}
                            {item.fallosTotales} fallos
                          </span>
                        </div>

                        <button
                          className="perfil-edit-button"
                          onClick={() => {
                            const encontrado = pacientes.find(
                              (p) => p.uid === item.pacienteUid
                            );
                            if (encontrado) {
                              setPacienteSeleccionado(encontrado);
                              setResultadoExpandidoId(item.id || null);
                            }
                          }}
                        >
                          Inspeccionar
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </>
        ) : !esAdmin ? (
          /* =========================================================
              VISTA ESTÁNDAR DEL PARTICIPANTE
          ========================================================== */
          <section className="perfil-card">
            <div className="perfil-card-header">
              <div>
                <h2>Mi actividad</h2>
                <p>Resumen de tu actividad en la plataforma.</p>
              </div>

              <button
                className="perfil-secondary-button"
                onClick={() => navigate("/resultados")}
              >
                Ver resultados
              </button>
            </div>

            <div className="perfil-stats">
              <div className="perfil-stat">
                <span className="perfil-stat-icon">
                  <Activity size={18} strokeWidth={1.75} aria-hidden="true" />
                </span>
                <div>
                  <strong className="tabular-nums">
                    {cargandoResultados ? "..." : totalEscenarios}
                  </strong>
                  <span>Escenarios realizados</span>
                </div>
              </div>

              <div className="perfil-stat">
                <span className="perfil-stat-icon">
                  <Percent size={18} strokeWidth={1.75} aria-hidden="true" />
                </span>
                <div>
                  <strong className="tabular-nums">
                    {cargandoResultados
                      ? "..."
                      : promedioPuntuacion !== null
                      ? `${promedioPuntuacion}%`
                      : "—"}
                  </strong>
                  <span>Puntuación promedio</span>
                </div>
              </div>

              <div className="perfil-stat">
                <span className="perfil-stat-icon">
                  <Clock size={18} strokeWidth={1.75} aria-hidden="true" />
                </span>
                <div>
                  <strong className="tabular-nums">
                    {cargandoResultados ? "..." : ultimaActividad}
                  </strong>
                  <span>Última actividad</span>
                </div>
              </div>
            </div>

            {resultados.length > 0 && (
              <div className="perfil-recent-section">
                <h3 className="perfil-recent-title">Historial reciente</h3>
                <div className="perfil-recent-list">
                  {resultados.slice(0, 3).map((r) => (
                    <div key={r.id} className="perfil-recent-item">
                      <div>
                        <strong className="perfil-recent-item-title">
                          {r.escenarioTitulo || "Escenario"}
                        </strong>
                        <span className="perfil-recent-item-meta">
                          {formatearFecha(r.creadoEn)} · {r.categoria}
                        </span>
                      </div>
                      <div className="admin-result-score-col">
                        <strong className="admin-global-history-score tabular-nums">
                          {r.puntuacion}%
                        </strong>
                        <span className="admin-global-history-counts tabular-nums">
                          {r.aciertosTotales} aciertos / {r.fallosTotales}{" "}
                          fallos
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>
        ) : null}

        {/* GESTIÓN DE ADMINISTRADORES (EXCLUSIVO SUPERADMINISTRADOR) */}
        {esSuperAdmin && vista === "perfil" && <GestionAdministradores />}

        {/* SEGURIDAD */}
        {mostrarCuenta && (
          <section className="perfil-card perfil-security">
            <div>
              <h2>Sesión</h2>
              <p>Cierra tu sesión actual de la plataforma interactiva de Increase.</p>
            </div>

            <button
              className="perfil-logout-button"
              onClick={handleCerrarSesion}
            >
              Cerrar sesión
            </button>
          </section>
        )}
      </main>

      <footer className="perfil-footer">
        © 2026 Increase · Plataforma de escenarios interactivos
      </footer>
    </div>
  );
}

export default Perfil;
