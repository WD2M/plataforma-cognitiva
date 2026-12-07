import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Activity,
  ArrowRight,
  CheckCircle2,
  Clock,
  Download,
  Layers,
  LayoutDashboard,
  LogOut,
  Plus,
  PlusSquare,
  Search,
  ShieldCheck,
  User,
  Users,
  X,
} from "lucide-react";
import "./Administracion.css";
import BrainLogo from "../../components/BrainLogo";
import { useAuth } from "../../context/AuthContext";
import { cerrarSesion } from "../../services/authService";
import {
  obtenerTodosLosResultados,
  obtenerPacientesConResultados,
  coincideBusquedaPaciente,
  type RegistroResultado,
  type PacienteMonitoreo,
} from "../../services/resultadosService";
import { collection, getDocs } from "firebase/firestore";
import * as XLSX from "xlsx";
import { db } from "../../firebase/config";
import type { Timestamp } from "firebase/firestore";

interface EscenarioItem {
  id: string;
  nombre: string;
  categoria: string;
  participantes: number;
  estado: string;
}

function formatearFechaHora(fecha: unknown): string {
  if (!fecha) return "—";
  try {
    const timestamp = fecha as Timestamp;
    const date = timestamp.toDate ? timestamp.toDate() : new Date(fecha as any);
    return date.toLocaleDateString("es-ES", {
      day: "2-digit",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "—";
  }
}

function formatearFechaExcel(fecha: unknown): string {
  if (!fecha) return "—";
  try {
    const timestamp = fecha as Timestamp;
    const date = timestamp.toDate
      ? timestamp.toDate()
      : new Date(fecha as string | number | Date);
    return date.toLocaleString("es-CO", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "—";
  }
}

function Administracion() {
  const navigate = useNavigate();
  const { user: currentUser, esSuperAdmin } = useAuth();

  // Estados de datos reales
  const [resultados, setResultados] = useState<RegistroResultado[]>([]);
  const [pacientes, setPacientes] = useState<PacienteMonitoreo[]>([]);
  const [escenarios, setEscenarios] = useState<EscenarioItem[]>([]);
  const [cargandoDatos, setCargandoDatos] = useState(true);
  const [avisoExportacion, setAvisoExportacion] = useState("");

  // Búsqueda y detalle de paciente
  const [busquedaUsuario, setBusquedaUsuario] = useState("");
  const [pacienteSeleccionado, setPacienteSeleccionado] =
    useState<PacienteMonitoreo | null>(null);
  const [partidaExpandidaId, setPartidaExpandidaId] = useState<string | null>(
    null
  );

  useEffect(() => {
    let activo = true;

    async function cargarInformacionAdmin() {
      try {
        const [listaResultados, listaPacientes, escenariosSnap] =
          await Promise.all([
            obtenerTodosLosResultados().catch(() => [] as RegistroResultado[]),
            obtenerPacientesConResultados().catch(() => [] as PacienteMonitoreo[]),
            getDocs(collection(db, "escenarios")).catch(() => null),
          ]);

        const listaEscenarios: EscenarioItem[] = escenariosSnap
          ? escenariosSnap.docs.map((docSnap) => {
              const d = docSnap.data();
              const totalParticipantes = listaResultados.filter(
                (r) =>
                  r.escenarioId === docSnap.id || r.escenarioTitulo === d.titulo
              ).length;

              return {
                id: docSnap.id,
                nombre: d.titulo || "Sin título",
                categoria: d.categoria || "General",
                participantes: totalParticipantes,
                estado: d.activo ? "Activo" : "Inactivo",
              };
            })
          : [];

        if (activo) {
          setResultados(listaResultados);
          setPacientes(listaPacientes);
          setEscenarios(listaEscenarios);
        }
      } catch (err) {
        console.error("Error cargando panel de administración:", err);
      } finally {
        if (activo) {
          setCargandoDatos(false);
        }
      }
    }

    cargarInformacionAdmin();

    return () => {
      activo = false;
    };
  }, []);

  // Evaluaciones de hoy
  const hoyStr = new Date().toDateString();
  const evaluacionesHoy = resultados.filter((r) => {
    if (!r.creadoEn) return false;
    try {
      const timestamp = r.creadoEn as Timestamp;
      const date = timestamp.toDate
        ? timestamp.toDate()
        : new Date(r.creadoEn as any);
      return date.toDateString() === hoyStr;
    } catch {
      return false;
    }
  }).length;

  // Filtrar pacientes por nombre o documento usando búsqueda normalizada e insensible a tildes/espacios
  const pacientesFiltrados = pacientes.filter((p) =>
    coincideBusquedaPaciente(p, busquedaUsuario)
  );

  const handleCerrarSesion = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    try {
      await cerrarSesion();
      navigate("/login");
    } catch (error) {
      console.error("Error cerrando sesión:", error);
    }
  };

  const handleExportarExcel = () => {
    setAvisoExportacion("");

    if (resultados.length === 0) {
      setAvisoExportacion(
        "Aún no hay evaluaciones registradas para exportar a Excel."
      );
      return;
    }

    const pacientesPorUid = new Map<string, PacienteMonitoreo>(
      pacientes.map((p) => [p.uid, p])
    );

    const encabezados = [
      "Nombre",
      "Correo",
      "Documento",
      "Edad",
      "Frecuencia de Olvidos",
      "Dificultad de Atención",
      "Objetivos",
      "Escenario",
      "Puntuación",
      "Aciertos",
      "Fallos",
      "Intentos",
      "Fecha de Evaluación",
    ];

    const filas = resultados.map((r) => {
      const pac = pacientesPorUid.get(r.userUid);
      return [
        pac?.nombreCompleto || r.usuarioNombre || "Participante",
        pac?.email || r.usuarioEmail || "—",
        pac?.documento || "Sin registrar",
        pac?.edad ?? "S/R",
        pac?.frecuenciaOlvidos ?? "S/R",
        pac?.percepcionDificultadesAtencion ?? "S/R",
        pac?.objetivos?.length ? pac.objetivos.join(" | ") : "S/R",
        r.escenarioTitulo || r.escenarioId,
        r.puntuacion,
        r.aciertosTotales ?? 0,
        r.fallosTotales ?? 0,
        r.intentosTotales ?? 0,
        formatearFechaExcel(r.creadoEn),
      ];
    });

    const tabla = [encabezados, ...filas];
    const hoja = XLSX.utils.aoa_to_sheet(tabla);

    // Ancho automático por columna basado en el contenido máximo
    hoja["!cols"] = encabezados.map((_, colIdx) => {
      const maxLen = tabla.reduce((max, fila) => {
        const valor = String(fila[colIdx] ?? "");
        return Math.max(max, valor.length);
      }, 10);
      return { wch: maxLen + 3 };
    });

    // Autofiltro sobre la fila de encabezados
    const ultimaColumna = XLSX.utils.encode_col(encabezados.length - 1);
    hoja["!autofilter"] = {
      ref: `A1:${ultimaColumna}${filas.length + 1}`,
    };

    const libro = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(libro, hoja, "Resultados Increase");

    const fechaArchivo = new Date().toISOString().slice(0, 10);
    XLSX.writeFile(libro, `increase-resultados-${fechaArchivo}.xlsx`);
  };

  return (
    <div className="admin-page">
      {/* SIDEBAR */}
      <aside className="admin-sidebar">
        <div className="admin-brand">
          <div className="admin-logo">
            <BrainLogo width={34} height={34} variant="white" />
          </div>

          <div>
            <strong>Increase</strong>
            <span>Administración</span>
          </div>
        </div>

        <nav className="admin-menu">
          <p className="menu-title">GENERAL</p>

          <Link to="/administracion" className="menu-item active">
            <LayoutDashboard size={17} strokeWidth={1.75} aria-hidden="true" />
            <span>Dashboard</span>
          </Link>

          <Link to="/perfil" className="menu-item">
            <User size={17} strokeWidth={1.75} aria-hidden="true" />
            <span>Mi Perfil</span>
          </Link>

          <p className="menu-title">GESTIÓN</p>

          <button
            className="menu-item"
            onClick={() => navigate("/pacientes")}
          >
            <Users size={17} strokeWidth={1.75} aria-hidden="true" />
            <span>Buscar Pacientes</span>
          </button>

          <button
            className="menu-item"
            onClick={() => navigate("/administracion/nuevo-escenario")}
          >
            <PlusSquare size={17} strokeWidth={1.75} aria-hidden="true" />
            <span>Nuevo Escenario</span>
          </button>

          {esSuperAdmin && (
            <button
              className="menu-item"
              onClick={() => navigate("/perfil#gestion-administradores")}
            >
              <ShieldCheck size={17} strokeWidth={1.75} aria-hidden="true" />
              <span>Gestión de Admins</span>
            </button>
          )}
        </nav>

        <div className="sidebar-bottom">
          <form onSubmit={handleCerrarSesion}>
            <button className="exit-button" type="submit">
              <LogOut size={15} strokeWidth={1.75} aria-hidden="true" />
              <span>Salir de la plataforma</span>
            </button>
          </form>
        </div>
      </aside>

      {/* MAIN */}
      <main className="admin-main">
        {/* TOPBAR */}
        <header className="admin-topbar">
          <div>
            <h1>Panel de administración</h1>
            <p>
              Monitorea pacientes, busca por nombre o documento y supervisa los
              resultados detallados.
            </p>
          </div>

          <button
            type="button"
            className="admin-profile"
            onClick={() => navigate("/perfil")}
          >
            <div className="admin-avatar">A</div>

            <div>
              <strong>Administrador</strong>
              <span>
                Ver mi perfil de supervisión{" "}
                <ArrowRight size={12} strokeWidth={1.75} aria-hidden="true" />
              </span>
            </div>
          </button>
        </header>

        {/* CONTENT */}
        <div className="admin-content">
          {/* STATS */}
          <section className="admin-stats">
            <div className="stat-card">
              <div className="stat-icon users-icon">
                <Users size={21} strokeWidth={1.75} aria-hidden="true" />
              </div>

              <div>
                <span>Usuarios registrados</span>
                <strong className="tabular-nums">
                  {cargandoDatos ? "..." : pacientes.length}
                </strong>
                <small>Total en sistema</small>
              </div>
            </div>

            <div className="stat-card">
              <div className="stat-icon scenarios-icon">
                <Layers size={21} strokeWidth={1.75} aria-hidden="true" />
              </div>

              <div>
                <span>Escenarios activos</span>
                <strong className="tabular-nums">
                  {cargandoDatos
                    ? "..."
                    : escenarios.filter((e) => e.estado === "Activo").length}
                </strong>
                <small className="tabular-nums">{escenarios.length} creados</small>
              </div>
            </div>

            <div className="stat-card">
              <div className="stat-icon results-icon">
                <Activity size={21} strokeWidth={1.75} aria-hidden="true" />
              </div>

              <div>
                <span>Evaluaciones realizadas</span>
                <strong className="tabular-nums">
                  {cargandoDatos ? "..." : resultados.length}
                </strong>
                <small>Historial total</small>
              </div>
            </div>

            <div className="stat-card">
              <div className="stat-icon activity-icon">
                <Clock size={21} strokeWidth={1.75} aria-hidden="true" />
              </div>

              <div>
                <span>Actividad hoy</span>
                <strong className="tabular-nums">
                  {cargandoDatos ? "..." : evaluacionesHoy}
                </strong>
                <small>Evaluaciones hoy</small>
              </div>
            </div>
          </section>

          {/* QUICK ACTIONS */}
          <section className="quick-actions">
            <div>
              <h2>Acciones rápidas</h2>
              <p>Accede rápidamente a las funciones principales.</p>
            </div>

            <div className="quick-buttons">
              <button
                onClick={() => navigate("/administracion/nuevo-escenario")}
              >
                <Plus size={16} strokeWidth={2} aria-hidden="true" />
                <span>Nuevo escenario</span>
              </button>

              <button onClick={() => navigate("/pacientes")}>
                <Users size={16} strokeWidth={1.75} aria-hidden="true" />
                <span>Monitoreo de Pacientes</span>
              </button>

              <button
                type="button"
                onClick={handleExportarExcel}
                disabled={cargandoDatos}
              >
                <Download size={16} strokeWidth={1.75} aria-hidden="true" />
                <span>Exportar a Excel (.xlsx)</span>
              </button>
            </div>
          </section>

          {avisoExportacion && (
            <div className="admin-export-notice" role="status">
              <span>{avisoExportacion}</span>
              <button
                type="button"
                aria-label="Cerrar aviso"
                onClick={() => setAvisoExportacion("")}
              >
                <X size={14} strokeWidth={2} aria-hidden="true" />
              </button>
            </div>
          )}

          {/* DETALLE DEL PACIENTE SELECCIONADO (SI HAY UNO ACTIVO) */}
          {pacienteSeleccionado && (
            <section className="admin-panel admin-detail-panel">
              <div className="admin-detail-header">
                <div>
                  <span className="admin-detail-eyebrow">
                    EXPEDIENTE CLÍNICO DEL PACIENTE
                  </span>
                  <h2 className="admin-detail-title">
                    {pacienteSeleccionado.nombreCompleto}
                  </h2>
                  <p className="admin-detail-meta">
                    Documento:{" "}
                    <strong>{pacienteSeleccionado.documento}</strong> · Correo:{" "}
                    {pacienteSeleccionado.email} · Edad:{" "}
                    {pacienteSeleccionado.edad
                      ? `${pacienteSeleccionado.edad} años`
                      : "S/R"}{" "}
                    · Escolaridad:{" "}
                    {pacienteSeleccionado.escolaridad || "S/R"}
                  </p>
                </div>

                <button
                  type="button"
                  className="admin-detail-close"
                  onClick={() => setPacienteSeleccionado(null)}
                >
                  <X size={14} strokeWidth={1.75} aria-hidden="true" />
                  <span>Cerrar expediente</span>
                </button>
              </div>

              {pacienteSeleccionado.resultados.length === 0 ? (
                <div className="admin-detail-empty">
                  Este paciente aún no registra resultados en los escenarios.
                </div>
              ) : (
                <div className="admin-detail-list">
                  {pacienteSeleccionado.resultados.map((res, idx) => {
                    const abierto = partidaExpandidaId === res.id;
                    const d = res.datosUnity;
                    return (
                      <div key={res.id || idx} className="admin-detail-item">
                        <div className="admin-detail-row">
                          <div>
                            <strong className="admin-detail-item-title">
                              {res.escenarioTitulo} ({res.categoria})
                            </strong>
                            <span className="admin-detail-item-date">
                              Fecha: {formatearFechaHora(res.creadoEn)}
                            </span>
                          </div>

                          <div className="admin-detail-item-right">
                            <div className="admin-detail-score-box">
                              <strong className="admin-detail-score tabular-nums">
                                {res.puntuacion}%
                              </strong>
                              <small className="admin-detail-counts tabular-nums">
                                {res.aciertosTotales} aciertos /{" "}
                                {res.fallosTotales} fallos
                              </small>
                            </div>

                            <button
                              type="button"
                              className="admin-detail-toggle"
                              onClick={() =>
                                setPartidaExpandidaId(
                                  abierto ? null : res.id || String(idx)
                                )
                              }
                            >
                              {abierto ? "Ocultar niveles" : "Detalle por nivel"}
                            </button>
                          </div>
                        </div>

                        {abierto && d && (
                          <div className="admin-detail-levels">
                            <div className="admin-detail-level-card">
                              <span>TUTORIAL</span>
                              <strong className="tabular-nums">
                                {d.aciertosNivelTutorial || 0} aciertos /{" "}
                                {d.fallosNivelTutorial || 0} fallos
                              </strong>
                            </div>
                            <div className="admin-detail-level-card">
                              <span>NIVEL 1</span>
                              <strong className="tabular-nums">
                                {d.aciertosNivel1 || 0} aciertos /{" "}
                                {d.fallosNivel1 || 0} fallos
                              </strong>
                            </div>
                            <div className="admin-detail-level-card">
                              <span>NIVEL 2</span>
                              <strong className="tabular-nums">
                                {d.aciertosNivel2 || 0} aciertos /{" "}
                                {d.fallosNivel2 || 0} fallos
                              </strong>
                            </div>
                            <div className="admin-detail-level-card">
                              <span>NIVEL 3</span>
                              <strong className="tabular-nums">
                                {d.aciertosNivel3 || 0} aciertos /{" "}
                                {d.fallosNivel3 || 0} fallos
                              </strong>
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

          {/* TWO COLUMNS */}
          <section className="admin-grid">
            {/* USERS WITH SEARCH BAR BY NAME OR DOCUMENT */}
            <div className="admin-panel">
              <div className="panel-header">
                <div>
                  <h2>Pacientes y Usuarios</h2>
                  <p>Busca por nombre o número de documento</p>
                </div>

                <Link to="/pacientes" className="view-all">
                  Buscador avanzado{" "}
                  <ArrowRight size={13} strokeWidth={1.75} aria-hidden="true" />
                </Link>
              </div>

              <div className="admin-inline-search-wrap">
                <div className="admin-inline-search-row">
                  <div className="admin-inline-search-box">
                    <Search
                      size={15}
                      strokeWidth={1.75}
                      className="admin-inline-search-icon"
                      aria-hidden="true"
                    />
                    <input
                      type="text"
                      placeholder="Buscar por nombre, apellido o documento..."
                      value={busquedaUsuario}
                      onChange={(e) => setBusquedaUsuario(e.target.value)}
                    />
                  </div>
                  {busquedaUsuario && (
                    <button
                      type="button"
                      className="admin-inline-clear-btn"
                      onClick={() => setBusquedaUsuario("")}
                    >
                      Limpiar
                    </button>
                  )}
                </div>
                {busquedaUsuario.trim() && (
                  <small className="admin-inline-search-count tabular-nums">
                    Mostrando {pacientesFiltrados.length} de {pacientes.length} paciente(s)
                  </small>
                )}
              </div>

              <div className="users-list">
                {pacientesFiltrados.map((usuario) => (
                  <div
                    className="user-row admin-user-row-clickable"
                    key={usuario.uid}
                    onClick={() => {
                      setPacienteSeleccionado(usuario);
                      setPartidaExpandidaId(null);
                    }}
                  >
                    <div className="user-row-avatar">
                      {usuario.nombreCompleto.charAt(0).toUpperCase()}
                    </div>

                    <div className="user-data">
                      <strong>
                        {usuario.nombreCompleto}
                        {usuario.uid === currentUser?.uid ? " (Tú)" : ""}
                      </strong>

                      <span>
                        Doc: {usuario.documento} · {usuario.email}
                      </span>
                    </div>

                    <div className="user-role">
                      <span className="role-badge tabular-nums">
                        {usuario.totalPartidas} partidas (
                        {usuario.promedioDesempeno}%)
                      </span>
                    </div>

                    <div>
                      <span className="status status-active">Ver detalle</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* SCENARIOS */}
            <div className="admin-panel">
              <div className="panel-header">
                <div>
                  <h2>Escenarios</h2>
                  <p>Actividades disponibles</p>
                </div>

                <button
                  className="view-all"
                  onClick={() => navigate("/administracion/nuevo-escenario")}
                >
                  <Plus size={14} strokeWidth={2} aria-hidden="true" />
                  <span>Agregar</span>
                </button>
              </div>

              <div className="scenario-list">
                {escenarios.map((escenario) => (
                  <div className="scenario-row" key={escenario.id}>
                    <div className="scenario-icon">
                      <BrainLogo width={26} height={26} />
                    </div>

                    <div className="scenario-data">
                      <strong>{escenario.nombre}</strong>

                      <span>{escenario.categoria}</span>
                    </div>

                    <div className="scenario-participants">
                      <strong className="tabular-nums">
                        {escenario.participantes}
                      </strong>

                      <span>evaluaciones</span>
                    </div>

                    <span className="status status-active">
                      {escenario.estado}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* ACTIVITY */}
          <section className="admin-panel activity-panel">
            <div className="panel-header">
              <div>
                <h2>Actividad reciente</h2>
                <p>Evaluaciones y resultados registrados en la plataforma</p>
              </div>

              <Link to="/pacientes" className="view-all">
                Ver todos en Monitoreo de Pacientes
              </Link>
            </div>

            <div className="activity-table">
              <div className="table-header">
                <span>Paciente</span>
                <span>Desempeño</span>
                <span>Escenario</span>
                <span>Fecha</span>
                <span>Acción</span>
              </div>

              {cargandoDatos ? (
                <div className="admin-table-empty">Cargando actividad...</div>
              ) : resultados.length === 0 ? (
                <div className="admin-table-empty">
                  No se han registrado evaluaciones todavía.
                </div>
              ) : (
                resultados.slice(0, 10).map((r) => {
                  const pac = pacientes.find((p) => p.uid === r.userUid);
                  return (
                    <div className="table-row" key={r.id}>
                      <span>
                        <strong className="admin-table-patient">
                          {pac?.nombreCompleto ||
                            r.usuarioNombre ||
                            "Participante"}
                        </strong>
                        <small className="admin-table-doc">
                          Doc: {pac?.documento || "S/R"}
                        </small>
                      </span>

                      <span>
                        <strong className="admin-table-score tabular-nums">
                          {r.puntuacion}%
                        </strong>{" "}
                        <small className="admin-table-counts tabular-nums">
                          ({r.aciertosTotales ?? 0} aciertos /{" "}
                          {r.fallosTotales ?? 0} fallos)
                        </small>
                      </span>

                      <span>{r.escenarioTitulo || r.escenarioId}</span>

                      <span className="tabular-nums">
                        {formatearFechaHora(r.creadoEn)}
                      </span>

                      <span>
                        <button
                          type="button"
                          className="admin-table-action-btn"
                          onClick={() => {
                            if (pac) {
                              setPacienteSeleccionado(pac);
                              setPartidaExpandidaId(r.id || null);
                              window.scrollTo({ top: 150, behavior: "smooth" });
                            }
                          }}
                        >
                          Ver detalle
                        </button>
                      </span>
                    </div>
                  );
                })
              )}
            </div>
          </section>

          {/* SYSTEM INFORMATION */}
          <section className="system-card">
            <div className="system-info">
              <div className="system-icon">
                <CheckCircle2 size={22} strokeWidth={1.75} aria-hidden="true" />
              </div>

              <div>
                <h3>Sistema operativo</h3>

                <p>
                  Todos los servicios principales de la plataforma se encuentran
                  disponibles.
                </p>
              </div>
            </div>

            <div className="system-status">
              <div>
                <span></span>
                Firebase
              </div>

              <div>
                <span></span>
                Base de datos
              </div>

              <div>
                <span></span>
                WebGL
              </div>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}

export default Administracion;
