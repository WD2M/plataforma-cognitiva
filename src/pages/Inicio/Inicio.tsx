import { useEffect, useRef, type MouseEvent } from "react";
import { Link } from "react-router-dom";
import {
  Activity,
  ArrowRight,
  Compass,
  Layers,
  LayoutDashboard,
  User,
} from "lucide-react";
import "./Inicio.css";

import { useAuth } from "../../context/AuthContext";
import BrainLogo from "../../components/BrainLogo";
import Navbar from "../../components/Navbar/Navbar";

function Inicio() {
  const { perfil, escenario, loading } = useAuth();
  const esAdmin = perfil?.rol?.toLowerCase() === "administrador";
  const stageRef = useRef<HTMLDivElement>(null);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const handleStageMove = (e: MouseEvent<HTMLDivElement>) => {
    const el = stageRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    const py = Math.min(1, Math.max(0, (e.clientY - rect.top) / rect.height));
    const rx = (0.5 - py) * 12;
    const ry = (px - 0.5) * 14;
    const mx = `${(px * 100).toFixed(1)}%`;
    const my = `${(py * 100).toFixed(1)}%`;

    if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(() => {
      el.style.setProperty("--rx", `${rx.toFixed(2)}deg`);
      el.style.setProperty("--ry", `${ry.toFixed(2)}deg`);
      el.style.setProperty("--mx", mx);
      el.style.setProperty("--my", my);
    });
  };

  const handleStageLeave = () => {
    const el = stageRef.current;
    if (!el) return;
    if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(() => {
      el.style.setProperty("--rx", "0deg");
      el.style.setProperty("--ry", "0deg");
      el.style.setProperty("--mx", "50%");
      el.style.setProperty("--my", "50%");
    });
  };

  return (
    <div className="home-page">
      {/* =====================================
          NAVBAR
      ====================================== */}

      <Navbar />

      {/* =====================================
          HERO
      ====================================== */}

      <main>
        <section className="home-hero">
          <div className="hero-content">
            <span className="hero-tag">
              {esAdmin ? "PANEL DE SUPERVISIÓN CLÍNICA" : "PLATAFORMA INTERACTIVA"}
            </span>

            <h1>
              {esAdmin ? "Supervisa el" : "Explora tu"}
              <br />

              <span>
                {esAdmin ? "desempeño cognitivo." : "experiencia cognitiva."}
              </span>
            </h1>

            <p>
              {esAdmin
                ? "Monitorea a los pacientes registrados, consulta sus evaluaciones por nombre o documento y analiza el desglose detallado de aciertos y fallos por nivel."
                : "Participa en escenarios interactivos diseñados para explorar diferentes procesos cognitivos como memoria, atención y funciones ejecutivas."}
            </p>

            <div className="hero-buttons">
              {esAdmin ? (
                <>
                  <Link to="/pacientes" className="primary-button">
                    <span>Monitorear pacientes</span>
                    <ArrowRight size={18} strokeWidth={1.75} aria-hidden="true" />
                  </Link>

                  <Link to="/administracion" className="secondary-button">
                    Panel de administración
                  </Link>
                </>
              ) : (
                <>
                  <Link to="/catalogo" className="primary-button">
                    <span>Explorar escenarios</span>
                    <ArrowRight size={18} strokeWidth={1.75} aria-hidden="true" />
                  </Link>

                  <Link to="/resultados" className="secondary-button">
                    Ver mi progreso
                  </Link>
                </>
              )}
            </div>
          </div>

          {/* Elemento visual 3D */}
          <div
            ref={stageRef}
            className="hero-visual"
            onMouseMove={handleStageMove}
            onMouseLeave={handleStageLeave}
          >
            <div className="visual-glow" aria-hidden="true"></div>

            <div className="brain-stage">
              <div className="brain-visor">
                <div className="brain-visor-grid" aria-hidden="true"></div>
                <div className="brain-visor-sheen" aria-hidden="true"></div>
                <div className="brain-visor-frame" aria-hidden="true"></div>

                <div className="brain-symbol">
                  <BrainLogo width={104} height={104} animated />
                </div>
              </div>

              <div className="floating-card card-top">
                <div className="floating-card-head">
                  <Layers size={15} strokeWidth={1.75} aria-hidden="true" />
                  <span>Escenarios</span>
                </div>

                <strong className="tabular-nums">
                  {escenario ? `${escenario.count}` : loading ? "Cargando..." : "0"}
                </strong>
              </div>

              <div className="floating-card card-bottom">
                <div className="floating-card-head">
                  <Activity size={15} strokeWidth={1.75} aria-hidden="true" />
                  <span>{esAdmin ? "Supervisión" : "Progreso"}</span>
                </div>

                <strong className="tabular-nums">
                  {esAdmin ? "Activa" : "78%"}
                </strong>

                <div className="progress-mini">
                  <div></div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* =====================================
            ACCESOS RÁPIDOS
        ====================================== */}

        <section className="quick-section">
          <div className="section-header">
            <div>
              <span className="section-label">ACCESO RÁPIDO</span>

              <h2>¿Qué quieres hacer?</h2>
            </div>
          </div>

          <div className="quick-grid">
            {/* Escenarios / Administración */}
            <Link
              to={esAdmin ? "/administracion" : "/catalogo"}
              className="quick-card"
            >
              <div className="quick-icon indigo">
                {esAdmin ? (
                  <LayoutDashboard size={18} strokeWidth={1.75} aria-hidden="true" />
                ) : (
                  <Compass size={18} strokeWidth={1.75} aria-hidden="true" />
                )}
              </div>

              <div>
                <h3>
                  {esAdmin ? "Panel Administrativo" : "Explorar escenarios"}
                </h3>

                <p>
                  {esAdmin
                    ? "Supervisa métricas, escenarios y actividad global."
                    : "Descubre las actividades interactivas disponibles."}
                </p>
              </div>

              <span className="card-arrow">
                <ArrowRight size={18} strokeWidth={1.75} aria-hidden="true" />
              </span>
            </Link>

            {/* Progreso / Pacientes */}
            <Link
              to={esAdmin ? "/pacientes" : "/resultados"}
              className="quick-card"
            >
              <div className="quick-icon violet">
                <Activity size={18} strokeWidth={1.75} aria-hidden="true" />
              </div>

              <div>
                <h3>
                  {esAdmin
                    ? "Buscar pacientes y resultados"
                    : "Consultar progreso"}
                </h3>

                <p>
                  {esAdmin
                    ? "Busca por nombre o documento e inspecciona sus informes."
                    : "Revisa tus resultados y desempeño."}
                </p>
              </div>

              <span className="card-arrow">
                <ArrowRight size={18} strokeWidth={1.75} aria-hidden="true" />
              </span>
            </Link>

            {/* Perfil */}
            <Link to="/perfil" className="quick-card">
              <div className="quick-icon slate">
                <User size={18} strokeWidth={1.75} aria-hidden="true" />
              </div>

              <div>
                <h3>{esAdmin ? "Perfil de Supervisor" : "Mi perfil"}</h3>

                <p>
                  {esAdmin
                    ? "Gestiona tu cuenta e historial de supervisión."
                    : "Administra la información de tu cuenta."}
                </p>
              </div>

              <span className="card-arrow">
                <ArrowRight size={18} strokeWidth={1.75} aria-hidden="true" />
              </span>
            </Link>
          </div>
        </section>

        {/* =====================================
            INFORMACIÓN
        ====================================== */}

        <section className="about-section">
          <div className="about-card">
            <div className="about-symbol">
              <BrainLogo width={56} height={56} variant="white" />
            </div>

            <div className="about-content">
              <span>SOBRE LA PLATAFORMA</span>

              <h2>
                Una experiencia interactiva para el estudio cognitivo.
              </h2>

              <p>
                Esta plataforma integra escenarios interactivos orientados al
                estudio de diferentes procesos cognitivos. Las actividades
                permiten registrar información relacionada con el desempeño del
                participante.
              </p>
            </div>
          </div>
        </section>
      </main>

      {/* =====================================
          FOOTER
      ====================================== */}

      <footer className="home-footer">
        <div className="footer-brand">
          <div className="home-brand-icon">
            <BrainLogo width={28} height={28} />
          </div>

          <span>Increase</span>
        </div>

        <p>© 2026 Increase</p>
      </footer>
    </div>
  );
}

export default Inicio;
