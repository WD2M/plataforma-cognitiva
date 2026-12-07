import { useParams, Link } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  Gauge,
  Info,
  Monitor,
} from "lucide-react";
import "./Escenario.css";
import BrainLogo from "../../components/BrainLogo";
import Navbar from "../../components/Navbar/Navbar";

import { useEffect, useRef, useState } from "react";
import { useAuth } from "../../context/AuthContext";
import {
  guardarOActualizarResultadoSesion,
  sanitizarDatosUnity,
} from "../../services/resultadosService";
import { obtenerEscenarioPorId } from "../../services/escenariosService";

interface EscenarioDetalle {
  id: string;
  titulo: string;
  categoria: string;
  descripcion: string;
  dificultad: string;
  duracion: string;
  instrucciones: string[];
  webglUrl: string;
}

const INSTRUCCIONES_POR_DEFECTO = [
  "Observa cuidadosamente los elementos que aparecen en pantalla.",
  "Sigue las indicaciones de la actividad interactiva.",
  "Responde con atención según tu criterio.",
  "Al finalizar podrás consultar tu desempeño.",
];

const escenariosFallback: Record<string, EscenarioDetalle> = {
  "1": {
    id: "1",
    titulo: "Memoria visual",
    categoria: "Memoria",
    descripcion:
      "Pon a prueba tu capacidad para recordar y reconocer diferentes elementos visuales.",
    dificultad: "Media",
    duracion: "5 - 10 minutos",
    instrucciones: [
      "Observa cuidadosamente los elementos que aparecen en pantalla.",
      "Memoriza la información presentada.",
      "Responde según lo que recuerdes.",
      "Al finalizar podrás consultar tu desempeño.",
    ],
    webglUrl: "https://wd2m.github.io/PruebaWebGL/JuegoCarro/",
  },
  "2": {
    id: "2",
    titulo: "Atención selectiva",
    categoria: "Atención",
    descripcion:
      "Actividad interactiva orientada a trabajar la atención y la identificación de estímulos.",
    dificultad: "Media",
    duracion: "5 - 10 minutos",
    instrucciones: [
      "Observa los estímulos que aparecen.",
      "Identifica aquellos que cumplen con la condición indicada.",
      "Responde lo más rápido y correctamente posible.",
      "Al terminar podrás consultar tu desempeño.",
    ],
    webglUrl: "https://wd2m.github.io/Landing_me/",
  },
  "3": {
    id: "3",
    titulo: "Secuencia lógica",
    categoria: "Funciones ejecutivas",
    descripcion:
      "Resuelve diferentes secuencias y patrones mediante el análisis de información.",
    dificultad: "Alta",
    duracion: "10 minutos",
    instrucciones: [
      "Analiza cuidadosamente cada secuencia.",
      "Identifica el patrón presente.",
      "Selecciona la respuesta que consideres correcta.",
      "Continúa hasta completar la actividad.",
    ],
    webglUrl: "https://1lxldbc3-3000.use2.devtunnels.ms/",
  },
};

function obtenerOrigenHttps(url: string): string | null {
  try {
    const parsed = new URL(url.trim());
    if (parsed.protocol !== "https:") return null;
    return parsed.origin;
  } catch {
    return null;
  }
}

function Escenario() {
  const { id } = useParams();
  const { user, perfil, loading: authLoading } = useAuth();

  const [escenario, setEscenario] = useState<EscenarioDetalle | null>(null);
  const [cargandoEscenario, setCargandoEscenario] = useState(true);
  const [errorEscenario, setErrorEscenario] = useState("");
  const [iframeCargando, setIframeCargando] = useState(true);
  const [estado, setEstado] = useState("Esperando inicio de la actividad...");
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const guardando = useRef(false);
  const resultadoGuardadoRef = useRef(false);
  const sesionDocIdRef = useRef<string | null>(null);
  const ultimoHashPartida = useRef<string>("");
  const maxJugadasSesionRef = useRef<number>(0);

  const [esMovilOPantallaEstrecha, setEsMovilOPantallaEstrecha] = useState(() => {
    if (typeof window === "undefined") return false;
    const uaMovil =
      /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(
        navigator.userAgent
      );
    return window.innerWidth < 768 || uaMovil;
  });

  useEffect(() => {
    function verificarPantalla() {
      const uaMovil =
        /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(
          navigator.userAgent
        );
      setEsMovilOPantallaEstrecha(window.innerWidth < 768 || uaMovil);
    }

    window.addEventListener("resize", verificarPantalla);
    return () => window.removeEventListener("resize", verificarPantalla);
  }, []);

  useEffect(() => {
    if (authLoading) return;

    let activo = true;

    async function cargarEscenario() {
      setCargandoEscenario(true);
      setErrorEscenario("");
      setIframeCargando(true);
      resultadoGuardadoRef.current = false;
      guardando.current = false;
      sesionDocIdRef.current = null;
      ultimoHashPartida.current = "";
      maxJugadasSesionRef.current = 0;

      const escenarioKey = id || "1";

      try {
        const remoto = id ? await obtenerEscenarioPorId(id) : null;
        if (!activo) return;

        if (remoto) {
          setEscenario({
            id: remoto.id,
            titulo: remoto.titulo,
            categoria: remoto.categoria,
            descripcion: remoto.descripcion,
            dificultad: remoto.dificultad,
            duracion: remoto.duracion,
            instrucciones:
              remoto.instrucciones && remoto.instrucciones.length > 0
                ? remoto.instrucciones
                : INSTRUCCIONES_POR_DEFECTO,
            webglUrl: remoto.webglUrl,
          });
        } else {
          const fallback =
            escenariosFallback[escenarioKey] ?? escenariosFallback["1"];
          setEscenario(fallback);
        }
      } catch (err) {
        console.error("Error cargando escenario desde Firestore:", err);
        if (!activo) return;
        const fallback = escenariosFallback[escenarioKey];
        if (fallback) {
          setEscenario(fallback);
        } else {
          setErrorEscenario(
            "No fue posible cargar la información del escenario. Intenta nuevamente."
          );
        }
      } finally {
        if (activo) {
          setCargandoEscenario(false);
        }
      }
    }

    cargarEscenario();

    return () => {
      activo = false;
    };
  }, [id, authLoading]);

  const webglOrigin = escenario ? obtenerOrigenHttps(escenario.webglUrl) : null;
  const webglUrlValida = Boolean(webglOrigin);

  useEffect(() => {
    if (!escenario || !webglOrigin) {
      return;
    }

    function recibirResultados(event: MessageEvent) {
      const origenesPermitidos = new Set([
        webglOrigin,
        window.location.origin,
      ]);

      if (!origenesPermitidos.has(event.origin)) {
        console.warn(
          "Mensaje postMessage rechazado por origen no autorizado:",
          event.origin
        );
        return;
      }

      if (
        !iframeRef.current?.contentWindow ||
        event.source !== iframeRef.current.contentWindow
      ) {
        console.warn(
          "Mensaje postMessage rechazado: el remitente no coincide con el iframe activo."
        );
        return;
      }

      if (!event.data || event.data.tipo !== "RESULTADOS_ESCENARIO") {
        return;
      }

      if (!user) {
        setEstado("Debes iniciar sesión para registrar tu actividad.");
        return;
      }

      try {
        const crudo: unknown =
          typeof event.data.datos === "string"
            ? JSON.parse(event.data.datos)
            : event.data.datos;

        // 1. Validar y sanitizar formato numérico y límites lógicos
        const resultado = sanitizarDatosUnity(crudo);
        if (!resultado) {
          return;
        }

        // 2. Comprobar que existan aciertos o fallos reales (no solo intentos o menús/color de carro)
        const totalAciertos =
          (resultado.aciertosNivelTutorial || 0) +
          (resultado.aciertosNivel1 || 0) +
          (resultado.aciertosNivel2 || 0) +
          (resultado.aciertosNivel3 || 0);

        const totalFallos =
          (resultado.fallosNivelTutorial || 0) +
          (resultado.fallosNivel1 || 0) +
          (resultado.fallosNivel2 || 0) +
          (resultado.fallosNivel3 || 0);

        const totalEvaluado = totalAciertos + totalFallos;

        // Si no hay ni un solo acierto ni fallo real, es menú inicial / cambio de color de carro.
        // Si veníamos de una partida anterior en la misma pestaña, reseteamos la referencia para que la nueva partida cree un nuevo informe en el historial.
        if (totalEvaluado === 0) {
          if (maxJugadasSesionRef.current > 0) {
            sesionDocIdRef.current = null;
            maxJugadasSesionRef.current = 0;
            ultimoHashPartida.current = "";
          }
          return;
        }

        // Si el usuario reinició la partida desde 0 dentro de Unity (los contadores bajaron respecto al máximo de esta sesión),
        // iniciamos un nuevo documento de informe para la nueva partida
        if (totalEvaluado < maxJugadasSesionRef.current) {
          sesionDocIdRef.current = null;
          maxJugadasSesionRef.current = 0;
          ultimoHashPartida.current = "";
        }
        maxJugadasSesionRef.current = totalEvaluado;

        // 3. Evitar guardar exactamente el mismo estado si no ha cambiado el marcador
        const hashEstado = `${resultado.nombreActualPlayer}_${totalAciertos}_${totalFallos}`;
        if (hashEstado === ultimoHashPartida.current) {
          return;
        }

        if (guardando.current || resultadoGuardadoRef.current) return;

        resultadoGuardadoRef.current = true;
        guardando.current = true;
        setEstado(
          `Progreso registrado: ${totalAciertos} aciertos, ${totalFallos} fallos...`
        );

        const nombreUsuario = perfil
          ? `${perfil.nombre} ${perfil.apellido}`.trim()
          : resultado.nombreActualPlayer || "Participante";

        guardarOActualizarResultadoSesion(
          sesionDocIdRef.current,
          user.uid,
          nombreUsuario,
          user.email || "",
          escenario!.id,
          escenario!.titulo,
          escenario!.categoria,
          resultado
        )
          .then((docId) => {
            sesionDocIdRef.current = docId;
            ultimoHashPartida.current = hashEstado;
            setEstado(
              `Informe guardado (${totalAciertos} aciertos / ${totalFallos} fallos).`
            );
          })
          .catch((error) => {
            console.error("Error guardando resultados:", error);
            resultadoGuardadoRef.current = false;
            setEstado("No se pudieron guardar los resultados.");
          })
          .finally(() => {
            guardando.current = false;
          });
      } catch (error) {
        console.error("Mensaje de Unity no parseable:", error);
      }
    }

    window.addEventListener("message", recibirResultados);

    return () => {
      window.removeEventListener("message", recibirResultados);
    };
  }, [user, perfil, escenario, webglOrigin]);

  if (cargandoEscenario) {
    return (
      <div className="escenario-page">
        <Navbar subtitle="Plataforma Cognitiva Increase" />
        <main className="escenario-container">
          <div style={{ padding: "64px 20px", textAlign: "center", color: "#64748b" }}>
            Cargando escenario interactivo...
          </div>
        </main>
      </div>
    );
  }

  if (errorEscenario || !escenario) {
    return (
      <div className="escenario-page">
        <Navbar subtitle="Plataforma Cognitiva Increase" />
        <main className="escenario-container">
          <div style={{ padding: "64px 20px", textAlign: "center" }}>
            <p style={{ color: "#b91c1c", marginBottom: "16px" }}>
              {errorEscenario || "Escenario no disponible."}
            </p>
            <Link to="/catalogo" className="btn-secondary">
              ← Volver a escenarios
            </Link>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="escenario-page">

      {/* NAVBAR */}
      <Navbar subtitle="Plataforma Cognitiva Increase" />

      {/* CONTENIDO */}
      <main className="escenario-container">

        {/* MIGAS */}
        <div className="breadcrumb">
          <Link to="/">Inicio</Link>
          <span>/</span>
          <Link to="/catalogo">Escenarios</Link>
          <span>/</span>
          <strong>{escenario.titulo}</strong>
        </div>

        {/* HEADER */}
        <section className="escenario-header">

          <div className="escenario-header-info">

            <span className="categoria-badge">
              {escenario.categoria}
            </span>

            <h1>{escenario.titulo}</h1>

            <p>{escenario.descripcion}</p>

            <div className="escenario-metadata">

              <div>
                <span>
                  <Gauge size={18} strokeWidth={1.75} aria-hidden="true" />
                </span>
                <div>
                  <small>Dificultad</small>
                  <strong>{escenario.dificultad}</strong>
                </div>
              </div>

              <div>
                <span>
                  <Clock size={18} strokeWidth={1.75} aria-hidden="true" />
                </span>
                <div>
                  <small>Duración</small>
                  <strong className="tabular-nums">{escenario.duracion}</strong>
                </div>
              </div>

            </div>

          </div>

          <div className="escenario-symbol">
            <BrainLogo width={84} height={84} />
          </div>

        </section>

        {/* INSTRUCCIONES */}
        <section className="instrucciones-section">

          <div className="section-title">
            <span className="title-icon">
              <Info size={18} strokeWidth={1.75} aria-hidden="true" />
            </span>

            <div>
              <h2>Instrucciones</h2>
              <p>Antes de comenzar, ten en cuenta lo siguiente.</p>
            </div>
          </div>

          <div className="instrucciones-list">

            {escenario.instrucciones.map((instruccion, index) => (
              <div className="instruccion" key={index}>

                <span className="instruction-number tabular-nums">
                  {index + 1}
                </span>

                <p>{instruccion}</p>

              </div>
            ))}

          </div>

        </section>

        {/* WEBGL */}
        <section className="webgl-section">
          {esMovilOPantallaEstrecha && (
            <div className="escenario-mobile-banner" role="note">
              <Monitor size={18} strokeWidth={1.75} aria-hidden="true" />
              <p>
                Para una experiencia óptima y el uso de controles de teclado, te
                recomendamos realizar los ejercicios cognitivos desde un
                computador de escritorio o portátil.
              </p>
            </div>
          )}

          <div className="webgl-header">

            <div>
              <span className="online-indicator"></span>
              <strong>Escenario interactivo</strong>
            </div>

            <span className="webgl-status">
              WebGL
            </span>

          </div>

          <div className="webgl-container">
            {!webglUrlValida ? (
              <div className="escenario-webgl-error">
                La URL del escenario WebGL no es válida o no utiliza protocolo HTTPS seguro.
              </div>
            ) : (
              <>
                {iframeCargando && (
                  <p role="status" className="escenario-webgl-loading">
                    Cargando entorno interactivo Unity WebGL...
                  </p>
                )}
                <iframe
                  ref={iframeRef}
                  src={escenario.webglUrl}
                  title={escenario.titulo}
                  className="webgl-frame"
                  onLoad={() => setIframeCargando(false)}
                  allowFullScreen
                />
              </>
            )}
          </div>
          <p role="status">{estado}</p>

          <p className="webgl-help">
            El escenario se ejecuta directamente en tu navegador.
            Utiliza las instrucciones indicadas para completar la actividad.
          </p>

        </section>

        {/* RESULTADOS */}
        <section className="resultado-info">

          <div className="resultado-icon">
            <CheckCircle2 size={20} strokeWidth={1.75} aria-hidden="true" />
          </div>

          <div>
            <h3>Al finalizar</h3>

            <p>
              Tu desempeño podrá ser registrado para consultar posteriormente
              tus resultados y evolución en las actividades realizadas.
            </p>
          </div>

        </section>

        {/* BOTONES */}
        <div className="escenario-actions">

          <Link
            to="/catalogo"
            className="btn-secondary"
          >
            <ArrowLeft size={16} strokeWidth={1.75} aria-hidden="true" />
            <span>Volver a escenarios</span>
          </Link>

          <Link
            to="/resultados"
            className="btn-primary"
          >
            <span>Ver mis resultados</span>
            <ArrowRight size={16} strokeWidth={1.75} aria-hidden="true" />
          </Link>

        </div>

      </main>

      {/* FOOTER */}
      <footer className="escenario-footer">

        <div>
          <strong>Increase</strong>
          <p>
            Plataforma web de escenarios interactivos
            para la exploración y el entrenamiento de procesos cognitivos.
          </p>
        </div>

        <span>
          © 2026 Increase
        </span>

      </footer>

    </div>
  );
}

export default Escenario;