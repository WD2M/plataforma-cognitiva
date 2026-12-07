import {
  addDoc,
  collection,
  getDocs,
  query,
  where,
  orderBy,
  serverTimestamp,
  Timestamp,
} from "firebase/firestore";
import { db } from "../firebase/config";

export interface DatosUnityEscenario {
  nombreActualPlayer: string;
  nombreHombre: string;
  nombreMujer: string;
  avatar: number;
  colorCarro: number;
  isMutedVolumen: boolean;
  musicaVolumen: number;
  EfectosVolumen: number;
  primeraVezEntrando: boolean;
  intentosNivelTutorial: number;
  intentosNivel1: number;
  intentosNivel2: number;
  intentosNivel3: number;
  aciertosNivelTutorial: number;
  aciertosNivel1: number;
  aciertosNivel2: number;
  aciertosNivel3: number;
  fallosNivelTutorial: number;
  fallosNivel1: number;
  fallosNivel2: number;
  fallosNivel3: number;
}

export interface RegistroResultado {
  id?: string;
  userUid: string;
  usuarioNombre?: string;
  usuarioEmail?: string;
  escenarioId: string;
  escenarioTitulo: string;
  categoria: string;
  puntuacion: number; // Porcentaje de 0 a 100
  aciertosTotales: number;
  fallosTotales: number;
  intentosTotales: number;
  datosUnity: DatosUnityEscenario;
  creadoEn?: Timestamp | Date | null;
}

const MAX_CONTADOR_NIVEL = 10000;

function sanitizarEnteroNoNegativo(valor: unknown, max = MAX_CONTADOR_NIVEL): number | null {
  if (typeof valor !== "number" || !Number.isFinite(valor) || valor < 0) {
    return null;
  }
  return Math.min(max, Math.trunc(valor));
}

function sanitizarEnteroOpcional(valor: unknown, max = MAX_CONTADOR_NIVEL): number {
  if (typeof valor !== "number" || !Number.isFinite(valor) || valor < 0) {
    return 0;
  }
  return Math.min(max, Math.trunc(valor));
}

function sanitizarVolumen(valor: unknown): number {
  if (typeof valor !== "number" || !Number.isFinite(valor) || valor < 0) {
    return 0;
  }
  return Math.min(100, valor);
}

function sanitizarTextoCorto(valor: unknown, fallback = ""): string {
  if (typeof valor !== "string") return fallback;
  return valor.trim().slice(0, 100);
}

/**
 * Valida y acota los datos recibidos desde el iframe de Unity WebGL vía postMessage.
 * Retorna null si el payload no es un objeto válido o contiene contadores de fallos inválidos.
 */
export function sanitizarDatosUnity(raw: unknown): DatosUnityEscenario | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return null;
  }

  const d = raw as Record<string, unknown>;
  const fallosNivel1 = sanitizarEnteroNoNegativo(d.fallosNivel1);
  const fallosNivel2 = sanitizarEnteroNoNegativo(d.fallosNivel2);
  const fallosNivel3 = sanitizarEnteroNoNegativo(d.fallosNivel3);

  if (fallosNivel1 === null || fallosNivel2 === null || fallosNivel3 === null) {
    return null;
  }

  return {
    nombreActualPlayer: sanitizarTextoCorto(d.nombreActualPlayer, "Participante"),
    nombreHombre: sanitizarTextoCorto(d.nombreHombre),
    nombreMujer: sanitizarTextoCorto(d.nombreMujer),
    avatar: sanitizarEnteroOpcional(d.avatar, 100),
    colorCarro: sanitizarEnteroOpcional(d.colorCarro, 100),
    isMutedVolumen: Boolean(d.isMutedVolumen),
    musicaVolumen: sanitizarVolumen(d.musicaVolumen),
    EfectosVolumen: sanitizarVolumen(d.EfectosVolumen),
    primeraVezEntrando: Boolean(d.primeraVezEntrando),
    intentosNivelTutorial: sanitizarEnteroOpcional(d.intentosNivelTutorial),
    intentosNivel1: sanitizarEnteroOpcional(d.intentosNivel1),
    intentosNivel2: sanitizarEnteroOpcional(d.intentosNivel2),
    intentosNivel3: sanitizarEnteroOpcional(d.intentosNivel3),
    aciertosNivelTutorial: sanitizarEnteroOpcional(d.aciertosNivelTutorial),
    aciertosNivel1: sanitizarEnteroOpcional(d.aciertosNivel1),
    aciertosNivel2: sanitizarEnteroOpcional(d.aciertosNivel2),
    aciertosNivel3: sanitizarEnteroOpcional(d.aciertosNivel3),
    fallosNivelTutorial: sanitizarEnteroOpcional(d.fallosNivelTutorial),
    fallosNivel1,
    fallosNivel2,
    fallosNivel3,
  };
}

// Calcular porcentaje de acierto basado en todos los niveles jugados (incluyendo Tutorial si hubo aciertos/fallos)
export function calcularPuntuacion(datos: DatosUnityEscenario): {
  puntuacion: number;
  aciertosTotales: number;
  fallosTotales: number;
  intentosTotales: number;
} {
  const aciertosNivelesPrincipales =
    (datos.aciertosNivel1 || 0) +
    (datos.aciertosNivel2 || 0) +
    (datos.aciertosNivel3 || 0);

  const fallosNivelesPrincipales =
    (datos.fallosNivel1 || 0) +
    (datos.fallosNivel2 || 0) +
    (datos.fallosNivel3 || 0);

  // Sumamos también el tutorial para que coincida siempre con lo que el jugador vio en pantalla
  const aciertosTotales =
    (datos.aciertosNivelTutorial || 0) + aciertosNivelesPrincipales;

  const fallosTotales =
    (datos.fallosNivelTutorial || 0) + fallosNivelesPrincipales;

  const intentosTotales =
    (datos.intentosNivelTutorial || 0) +
    (datos.intentosNivel1 || 0) +
    (datos.intentosNivel2 || 0) +
    (datos.intentosNivel3 || 0);

  const totalEvaluado = aciertosTotales + fallosTotales;

  let puntuacion = 0;
  if (totalEvaluado > 0) {
    puntuacion = Math.round((aciertosTotales / totalEvaluado) * 100);
  } else {
    puntuacion = 0;
  }

  // Asegurar rango 0 - 100
  puntuacion = Math.max(0, Math.min(100, puntuacion));

  return {
    puntuacion,
    aciertosTotales,
    fallosTotales,
    intentosTotales,
  };
}

// Guardar el resultado de la sesión actual como documento inmutable en Firestore
export async function guardarOActualizarResultadoSesion(
  _sesionDocId: string | null,
  userUid: string,
  usuarioNombre: string,
  usuarioEmail: string,
  escenarioId: string,
  escenarioTitulo: string,
  categoria: string,
  datosUnity: DatosUnityEscenario
): Promise<string> {
  const calculo = calcularPuntuacion(datosUnity);

  const payload = {
    userUid,
    usuarioNombre,
    usuarioEmail,
    escenarioId,
    escenarioTitulo,
    categoria,
    puntuacion: calculo.puntuacion,
    aciertosTotales: calculo.aciertosTotales,
    fallosTotales: calculo.fallosTotales,
    intentosTotales: calculo.intentosTotales,
    datosUnity,
    creadoEn: serverTimestamp(),
  };

  // Las reglas de Firestore exigen inmutabilidad (allow update, delete: if false),
  // por lo que cada snapshot válido de partida se registra como un documento nuevo.
  const docRef = await addDoc(collection(db, "resultados"), payload);
  return docRef.id;
}

// Mantener alias por compatibilidad
export async function guardarResultadoEscenario(
  userUid: string,
  usuarioNombre: string,
  usuarioEmail: string,
  escenarioId: string,
  escenarioTitulo: string,
  categoria: string,
  datosUnity: DatosUnityEscenario
): Promise<string> {
  return guardarOActualizarResultadoSesion(
    null,
    userUid,
    usuarioNombre,
    usuarioEmail,
    escenarioId,
    escenarioTitulo,
    categoria,
    datosUnity
  );
}

// Normalizar un documento de Firestore (por si es antiguo o tiene estructura previa)
function normalizarDocumento(id: string, raw: Record<string, any>): RegistroResultado | null {
  const datosUnity: DatosUnityEscenario | undefined = raw.datosUnity || raw.datos;

  // Caso legacy: cuando se guardaban puntuacion y errores en la raíz sin datosUnity
  const tieneFormatoAntiguoRaiz =
    !datosUnity &&
    (typeof raw.puntuacion === "number" || typeof raw.errores === "number");

  const calculo = datosUnity
    ? calcularPuntuacion(datosUnity)
    : {
        puntuacion: typeof raw.puntuacion === "number" ? raw.puntuacion : 0,
        aciertosTotales:
          raw.aciertosTotales ??
          (tieneFormatoAntiguoRaiz ? Number(raw.puntuacion || 0) : 0),
        fallosTotales:
          raw.fallosTotales ??
          (tieneFormatoAntiguoRaiz ? Number(raw.errores || 0) : 0),
        intentosTotales: raw.intentosTotales ?? 0,
      };

  // Filtrar únicamente registros basura que tengan 0 aciertos, 0 fallos y 0 puntuación
  if (
    calculo.aciertosTotales === 0 &&
    calculo.fallosTotales === 0 &&
    calculo.puntuacion === 0
  ) {
    return null;
  }

  return {
    id,
    // Si era un documento cuyo ID era el propio UID del usuario, también lo tomamos como fallback
    userUid: raw.userUid || raw.useruid || raw.uid || raw.usuarioId || id,
    usuarioNombre:
      raw.usuarioNombre ||
      datosUnity?.nombreActualPlayer ||
      "Participante",
    usuarioEmail: raw.usuarioEmail || "",
    escenarioId: raw.escenarioId || "1",
    escenarioTitulo: raw.escenarioTitulo || "Memoria visual",
    categoria: raw.categoria || "Memoria",
    puntuacion: calculo.puntuacion,
    aciertosTotales: calculo.aciertosTotales,
    fallosTotales: calculo.fallosTotales,
    intentosTotales: calculo.intentosTotales,
    datosUnity: datosUnity as DatosUnityEscenario,
    creadoEn: raw.creadoEn || null,
  };
}

// Obtener historial de resultados de un usuario (conservando todas las partidas jugadas).
// Los registros con 0 aciertos, 0 fallos y 0 puntuación se filtran en memoria al normalizar,
// respetando la inmutabilidad (allow delete: if false) en firestore.rules.
export async function obtenerResultadosUsuario(
  userUid: string
): Promise<RegistroResultado[]> {
  try {
    const q = query(
      collection(db, "resultados"),
      where("userUid", "==", userUid),
      orderBy("creadoEn", "desc")
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((docSnap) => normalizarDocumento(docSnap.id, docSnap.data()))
      .filter((item): item is RegistroResultado => item !== null);
  } catch (error) {
    console.warn("Fallo con orderBy, ordenando localmente:", error);
    const fallbackQ = query(
      collection(db, "resultados"),
      where("userUid", "==", userUid)
    );
    const fallbackSnap = await getDocs(fallbackQ);
    const validos = fallbackSnap.docs
      .map((docSnap) => normalizarDocumento(docSnap.id, docSnap.data()))
      .filter((item): item is RegistroResultado => item !== null);

    return validos.sort((a, b) => {
      const fechaA = (a.creadoEn as Timestamp)?.toMillis?.() || 0;
      const fechaB = (b.creadoEn as Timestamp)?.toMillis?.() || 0;
      return fechaB - fechaA;
    });
  }
}

// Obtener todos los resultados para el administrador
export async function obtenerTodosLosResultados(): Promise<RegistroResultado[]> {
  try {
    const q = query(collection(db, "resultados"), orderBy("creadoEn", "desc"));
    const snap = await getDocs(q);
    return snap.docs
      .map((docSnap) => normalizarDocumento(docSnap.id, docSnap.data()))
      .filter((item): item is RegistroResultado => item !== null);
  } catch (error) {
    console.warn("Fallo con orderBy general, fallback sin ordenar:", error);
    const snap = await getDocs(collection(db, "resultados"));
    const validos = snap.docs
      .map((docSnap) => normalizarDocumento(docSnap.id, docSnap.data()))
      .filter((item): item is RegistroResultado => item !== null);

    return validos.sort((a, b) => {
      const fechaA = (a.creadoEn as Timestamp)?.toMillis?.() || 0;
      const fechaB = (b.creadoEn as Timestamp)?.toMillis?.() || 0;
      return fechaB - fechaA;
    });
  }
}

export interface PacienteMonitoreo {
  uid: string;
  nombre: string;
  apellido: string;
  nombreCompleto: string;
  documento: string;
  email: string;
  rol: string;
  estado: boolean;
  edad?: number;
  genero?: string;
  escolaridad?: string;
  ciudad?: string;
  ocupacionActual?: string;
  diagnosticoDificultad?: string;
  frecuenciaOlvidos?: number;
  percepcionDificultadesAtencion?: number;
  objetivos?: string[];
  resultados: RegistroResultado[];
  totalPartidas: number;
  promedioDesempeno: number;
  aciertosAcumulados: number;
  fallosAcumulados: number;
  ultimaFecha: Timestamp | Date | null;
}

export interface DiagnosticoPacientes {
  pacientes: PacienteMonitoreo[];
  errorPermisosUsuarios: boolean;
  errorPermisosCaracterizaciones: boolean;
}

// Normalización de texto insensible a mayúsculas, tildes y espacios redundantes
export function normalizarTexto(texto: string): string {
  if (!texto) return "";
  return texto
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

// Comparador inteligente para búsqueda de pacientes por nombre, documento o correo
export function coincideBusquedaPaciente(
  paciente: PacienteMonitoreo,
  termino: string
): boolean {
  const normTermino = normalizarTexto(termino);
  if (!normTermino) return true;

  // 1. Coincidencia por nombre completo
  const normNombre = normalizarTexto(paciente.nombreCompleto);
  if (normNombre.includes(normTermino)) return true;

  // 2. Coincidencia por correo
  const normEmail = normalizarTexto(paciente.email);
  if (normEmail.includes(normTermino)) return true;

  // 3. Coincidencia por documento numérico sin formato (elimina puntos, espacios y guiones)
  const docTerminoNumeros = termino.replace(/\D/g, "");
  const pacDocNumeros = (paciente.documento || "").replace(/\D/g, "");
  if (docTerminoNumeros.length > 0 && pacDocNumeros.includes(docTerminoNumeros)) {
    return true;
  }

  // 4. Coincidencia por documento textual
  const normDoc = normalizarTexto(paciente.documento);
  if (normDoc.includes(normTermino)) return true;

  return false;
}

// Obtener directorio completo de pacientes/participantes con diagnóstico de permisos
export async function obtenerDiagnosticoPacientes(): Promise<DiagnosticoPacientes> {
  let errorPermisosUsuarios = false;
  let errorPermisosCaracterizaciones = false;

  const [usersSnap, caractSnap, todosResultados] = await Promise.all([
    getDocs(collection(db, "users")).catch((err) => {
      console.warn("Aviso Firestore: No se pudo leer la colección 'users' (posible restricción de reglas):", err);
      errorPermisosUsuarios = true;
      return null;
    }),
    getDocs(collection(db, "caracterizaciones")).catch((err) => {
      console.warn("Aviso Firestore: No se pudo leer la colección 'caracterizaciones' (posible restricción de reglas):", err);
      errorPermisosCaracterizaciones = true;
      return null;
    }),
    obtenerTodosLosResultados().catch((err) => {
      console.warn("Error leyendo colección resultados:", err);
      return [] as RegistroResultado[];
    }),
  ]);

  const caractMap: Record<string, Record<string, any>> = {};
  if (caractSnap) {
    for (const cDoc of caractSnap.docs) {
      const data = cDoc.data();
      const uid = data.usuarioId || cDoc.id;
      caractMap[uid] = data;
    }
  }

  const resultadosPorUid: Record<string, RegistroResultado[]> = {};
  for (const r of todosResultados) {
    const keyUid = r.userUid || "sin-uid";
    if (!resultadosPorUid[keyUid]) {
      resultadosPorUid[keyUid] = [];
    }
    resultadosPorUid[keyUid].push(r);
  }

  const listaPacientes: PacienteMonitoreo[] = [];
  const uidsProcesados = new Set<string>();

  if (usersSnap) {
    for (const uDoc of usersSnap.docs) {
      const data = uDoc.data();
      const uid = uDoc.id;
      uidsProcesados.add(uid);

      const caract = caractMap[uid] || {};
      const misResultados = resultadosPorUid[uid] || [];

      const nombre = (data.nombre || "").trim();
      const apellido = (data.apellido || "").trim();
      const nombreCompleto =
        `${nombre} ${apellido}`.trim() ||
        misResultados[0]?.usuarioNombre ||
        "Participante";
      const documento =
        String(data.documento || caract.documento || "").trim() ||
        "Sin registrar";

      const totalPartidas = misResultados.length;
      const promedioDesempeno =
        totalPartidas > 0
          ? Math.round(
              misResultados.reduce((acc, item) => acc + item.puntuacion, 0) /
                totalPartidas
            )
          : 0;

      const aciertosAcumulados = misResultados.reduce(
        (acc, item) => acc + item.aciertosTotales,
        0
      );
      const fallosAcumulados = misResultados.reduce(
        (acc, item) => acc + item.fallosTotales,
        0
      );

      listaPacientes.push({
        uid,
        nombre,
        apellido,
        nombreCompleto,
        documento,
        email: data.email || misResultados[0]?.usuarioEmail || "—",
        rol: data.rol || "participante",
        estado: Boolean(data.estado),
        edad: data.edad ?? caract.edad,
        genero: data.genero || caract.genero || "",
        escolaridad: data.escolaridad || caract.escolaridad || "",
        ciudad: data.ciudad || caract.ciudad || "",
        ocupacionActual: data.ocupacionActual || caract.ocupacionActual || "",
        diagnosticoDificultad: data.diagnosticoDificultad || caract.diagnosticoDificultad || "",
        frecuenciaOlvidos:
          typeof caract.frecuenciaOlvidos === "number"
            ? caract.frecuenciaOlvidos
            : undefined,
        percepcionDificultadesAtencion:
          typeof caract.percepcionDificultadesAtencion === "number"
            ? caract.percepcionDificultadesAtencion
            : undefined,
        objetivos: data.objetivos || caract.objetivos || [],
        resultados: misResultados,
        totalPartidas,
        promedioDesempeno,
        aciertosAcumulados,
        fallosAcumulados,
        ultimaFecha: misResultados[0]?.creadoEn || data.creadoEn || null,
      });
    }
  }

  // Si existen resultados en la colección `resultados` de algún usuario cuyo documento en `users` no apareció o tenía otro ID,
  // también lo reconstruimos y mostramos para que nunca se oculte un jugador con partidas registradas
  for (const [uid, misResultados] of Object.entries(resultadosPorUid)) {
    if (uidsProcesados.has(uid)) continue;

    const caract = caractMap[uid] || {};
    const primerResultado = misResultados[0];
    const nombreCompleto =
      primerResultado?.usuarioNombre ||
      primerResultado?.datosUnity?.nombreActualPlayer ||
      "Participante";

    const totalPartidas = misResultados.length;
    const promedioDesempeno =
      totalPartidas > 0
        ? Math.round(
            misResultados.reduce((acc, item) => acc + item.puntuacion, 0) /
              totalPartidas
          )
        : 0;

    const aciertosAcumulados = misResultados.reduce(
      (acc, item) => acc + item.aciertosTotales,
      0
    );
    const fallosAcumulados = misResultados.reduce(
      (acc, item) => acc + item.fallosTotales,
      0
    );

    listaPacientes.push({
      uid,
      nombre: nombreCompleto,
      apellido: "",
      nombreCompleto,
      documento: String(caract.documento || "").trim() || "Sin registrar",
      email: primerResultado?.usuarioEmail || "—",
      rol: "participante",
      estado: true,
      edad: caract.edad,
      genero: caract.genero,
      escolaridad: caract.escolaridad,
      ciudad: caract.ciudad,
      ocupacionActual: caract.ocupacionActual,
      diagnosticoDificultad: caract.diagnosticoDificultad,
      frecuenciaOlvidos:
        typeof caract.frecuenciaOlvidos === "number"
          ? caract.frecuenciaOlvidos
          : undefined,
      percepcionDificultadesAtencion:
        typeof caract.percepcionDificultadesAtencion === "number"
          ? caract.percepcionDificultadesAtencion
          : undefined,
      objetivos: caract.objetivos,
      resultados: misResultados,
      totalPartidas,
      promedioDesempeno,
      aciertosAcumulados,
      fallosAcumulados,
      ultimaFecha: primerResultado?.creadoEn || null,
    });
  }

  // Ordenar: primero los usuarios que tienen partidas jugadas (del que tiene más recientes al más antiguo)
  const pacientesOrdenados = listaPacientes.sort((a, b) => {
    if (b.totalPartidas !== a.totalPartidas) {
      return b.totalPartidas - a.totalPartidas;
    }
    const fA = (a.ultimaFecha as Timestamp)?.toMillis?.() || 0;
    const fB = (b.ultimaFecha as Timestamp)?.toMillis?.() || 0;
    return fB - fA;
  });

  return {
    pacientes: pacientesOrdenados,
    errorPermisosUsuarios,
    errorPermisosCaracterizaciones,
  };
}

// Función principal que mantiene retrocompatibilidad
export async function obtenerPacientesConResultados(): Promise<PacienteMonitoreo[]> {
  const diagnostico = await obtenerDiagnosticoPacientes();
  return diagnostico.pacientes;
}
