import {
  deleteApp,
  getApps,
  initializeApp,
  type FirebaseApp,
} from "firebase/app";
import {
  createUserWithEmailAndPassword,
  getAuth,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
} from "firebase/auth";
import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  where,
  type Timestamp,
} from "firebase/firestore";

import { auth, db, firebaseConfig } from "../firebase/config";

export interface AdministradorItem {
  uid: string;
  nombre: string;
  apellido: string;
  email: string;
  rol: string;
  esSuperAdmin: boolean;
  creadoEn?: Timestamp | unknown;
}

export async function registrarUsuario(
  nombre: string,
  apellido: string,
  email: string,
  password: string,
  documento: string = ""
) {
  const credential = await createUserWithEmailAndPassword(
    auth,
    email,
    password
  );

  const user = credential.user;

  await setDoc(doc(db, "users", user.uid), {
    nombre: nombre,
    apellido: apellido,
    documento: documento.trim(),
    email: email,
    rol: "participante",
    creadoEn: serverTimestamp(),
    estado: false,
  });

  return user;
}

export async function iniciarSesion(email: string, password: string) {
  const credential = await signInWithEmailAndPassword(auth, email, password);

  return credential.user;
}

export async function cerrarSesion() {
  await signOut(auth);
}

export async function enviarRecuperacionContrasena(email: string) {
  auth.languageCode = "es";
  await sendPasswordResetEmail(auth, email.trim());
}

export async function obtenerEstadoAccesoUsuario(uid: string): Promise<{
  existe: boolean;
  rol: string | null;
}> {
  const snap = await getDoc(doc(db, "users", uid));
  if (!snap.exists()) {
    return { existe: false, rol: null };
  }
  const data = snap.data();
  return {
    existe: true,
    rol: typeof data?.rol === "string" ? data.rol : null,
  };
}

export async function obtenerRolUsuario(uid: string): Promise<string | null> {
  const { existe, rol } = await obtenerEstadoAccesoUsuario(uid);
  return existe ? rol : null;
}

function dividirNombreCompleto(nombreCompleto: string): {
  nombre: string;
  apellido: string;
} {
  const partes = nombreCompleto.trim().split(/\s+/).filter(Boolean);
  if (partes.length === 0) {
    return { nombre: "", apellido: "" };
  }
  if (partes.length === 1) {
    return { nombre: partes[0], apellido: "" };
  }
  const nombre = partes[0];
  const apellido = partes.slice(1).join(" ");
  return { nombre, apellido };
}

export async function crearAdministrador(datos: {
  nombreCompleto: string;
  email: string;
  password: string;
}): Promise<AdministradorItem> {
  const nombreLimpio = datos.nombreCompleto.trim();
  const emailLimpio = datos.email.trim().toLowerCase();
  const { nombre, apellido } = dividirNombreCompleto(nombreLimpio);

  const secondaryName = "SecondaryAdminCreator";
  const existente = getApps().find((appItem) => appItem.name === secondaryName);
  if (existente) {
    await deleteApp(existente);
  }

  let secondaryApp: FirebaseApp | null = null;
  let secondaryAuth: ReturnType<typeof getAuth> | null = null;

  try {
    secondaryApp = initializeApp(firebaseConfig, secondaryName);
    secondaryAuth = getAuth(secondaryApp);

    const credential = await createUserWithEmailAndPassword(
      secondaryAuth,
      emailLimpio,
      datos.password
    );
    const nuevoUid = credential.user.uid;

    // Se escribe con la instancia principal `db` (autenticada como el administrador actual)
    // para que firestore.rules valide correctamente `isSuperAdmin()`.
    await setDoc(doc(db, "users", nuevoUid), {
      nombre,
      apellido,
      documento: "",
      email: emailLimpio,
      rol: "administrador",
      esSuperAdmin: false,
      creadoEn: serverTimestamp(),
      estado: true,
    });

    return {
      uid: nuevoUid,
      nombre,
      apellido,
      email: emailLimpio,
      rol: "administrador",
      esSuperAdmin: false,
    };
  } finally {
    if (secondaryAuth) {
      await signOut(secondaryAuth).catch(() => {});
    }
    if (secondaryApp) {
      await deleteApp(secondaryApp).catch(() => {});
    }
  }
}

export async function listarAdministradores(): Promise<AdministradorItem[]> {
  const q = query(
    collection(db, "users"),
    where("rol", "==", "administrador")
  );
  const snap = await getDocs(q);

  const lista: AdministradorItem[] = snap.docs.map((docSnap) => {
    const data = docSnap.data();
    return {
      uid: docSnap.id,
      nombre: typeof data.nombre === "string" ? data.nombre : "",
      apellido: typeof data.apellido === "string" ? data.apellido : "",
      email: typeof data.email === "string" ? data.email : "",
      rol: typeof data.rol === "string" ? data.rol : "administrador",
      esSuperAdmin: data.esSuperAdmin === true,
      creadoEn: data.creadoEn,
    };
  });

  return lista.sort((a, b) => {
    const nombreA = `${a.nombre} ${a.apellido}`.trim().toLowerCase();
    const nombreB = `${b.nombre} ${b.apellido}`.trim().toLowerCase();
    return nombreA.localeCompare(nombreB, "es");
  });
}
