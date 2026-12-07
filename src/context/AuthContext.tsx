import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";

import { onAuthStateChanged, type User } from "firebase/auth";
import { collection, doc, getCountFromServer, getDoc } from "firebase/firestore";

import { auth, db } from "../firebase/config";

export interface PerfilUsuario {
  nombre: string;
  apellido: string;
  email: string;
  rol: string;
  esSuperAdmin?: boolean;
  estado: boolean;
  documento?: string;
}

interface Escenarios {
  count: number;
}

interface AuthContextType {
  user: User | null;
  perfil: PerfilUsuario | null;
  esSuperAdmin: boolean;
  escenario: Escenarios | null;
  loading: boolean;
  verificandoAcceso: boolean;
  setVerificandoAcceso: (valor: boolean) => void;
  profileError: string | null;
  recargarPerfil: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  perfil: null,
  esSuperAdmin: false,
  escenario: null,
  loading: true,
  verificandoAcceso: false,
  setVerificandoAcceso: () => {},
  profileError: null,
  recargarPerfil: async () => {},
});

interface Props {
  children: ReactNode;
}

const MAX_REINTENTOS_PERFIL = 3;
const RETRASO_REINTENTO_MS = 350;

function esperar(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function AuthProvider({ children }: Props) {
  const [user, setUser] = useState<User | null>(null);
  const [perfil, setPerfil] = useState<PerfilUsuario | null>(null);
  const [loading, setLoading] = useState(true);
  const [verificandoAcceso, setVerificandoAccesoState] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [escenario, setEscenario] = useState<Escenarios | null>(null);
  const solicitudIdRef = useRef(0);
  const verificandoAccesoRef = useRef(false);

  const cargarPerfilYConteo = useCallback(async (currentUser: User) => {
    const solicitudId = ++solicitudIdRef.current;
    const esObsoleta = () => solicitudId !== solicitudIdRef.current;

    setLoading(true);
    setProfileError(null);

    try {
      const usuarioRef = doc(db, "users", currentUser.uid);
      let usuarioSnap = await getDoc(usuarioRef);

      // Reintento corto ante race condition tras createUserWithEmailAndPassword + setDoc
      for (
        let intento = 1;
        !usuarioSnap.exists() && intento < MAX_REINTENTOS_PERFIL;
        intento++
      ) {
        await esperar(RETRASO_REINTENTO_MS);
        if (esObsoleta()) return;
        usuarioSnap = await getDoc(usuarioRef);
      }

      if (esObsoleta()) return;

      if (usuarioSnap.exists()) {
        setPerfil(usuarioSnap.data() as PerfilUsuario);
        setProfileError(null);
      } else {
        setPerfil(null);
        setProfileError(
          "No encontramos tu perfil de usuario. Si acabas de crear tu cuenta, intenta nuevamente."
        );
      }

      try {
        const escenariosRef = collection(db, "escenarios");
        const escenariosSnap = await getCountFromServer(escenariosRef);
        if (!esObsoleta() && escenariosSnap.data) {
          setEscenario(escenariosSnap.data() as unknown as Escenarios);
        }
      } catch (countError) {
        console.warn("No se pudo obtener el conteo de escenarios:", countError);
      }
    } catch (error) {
      if (esObsoleta()) return;
      console.error("Error cargando perfil:", error);
      setPerfil(null);
      setProfileError(
        "Ocurrió un problema de conexión o permisos al cargar tu perfil."
      );
    } finally {
      if (!esObsoleta()) {
        setLoading(false);
      }
    }
  }, []);

  const recargarPerfil = useCallback(async () => {
    const currentUser = auth.currentUser;
    if (!currentUser) {
      setUser(null);
      setPerfil(null);
      setProfileError(null);
      setLoading(false);
      return;
    }
    await cargarPerfilYConteo(currentUser);
  }, [cargarPerfilYConteo]);

  const setVerificandoAcceso = useCallback(
    (valor: boolean) => {
      verificandoAccesoRef.current = valor;
      setVerificandoAccesoState(valor);

      if (!valor) {
        const currentUser = auth.currentUser;
        if (currentUser) {
          setUser(currentUser);
          void cargarPerfilYConteo(currentUser);
        } else {
          solicitudIdRef.current++;
          setUser(null);
          setPerfil(null);
          setEscenario(null);
          setProfileError(null);
          setLoading(false);
        }
      }
    },
    [cargarPerfilYConteo]
  );

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      if (verificandoAccesoRef.current) {
        return;
      }

      setLoading(true);
      setProfileError(null);
      setUser(currentUser);

      if (!currentUser) {
        solicitudIdRef.current++;
        setPerfil(null);
        setEscenario(null);
        setLoading(false);
        return;
      }

      await cargarPerfilYConteo(currentUser);
    });

    return unsubscribe;
  }, [cargarPerfilYConteo]);

  const esSuperAdmin =
    perfil?.rol?.toLowerCase() === "administrador" &&
    perfil?.esSuperAdmin === true;

  return (
    <AuthContext.Provider
      value={{
        user,
        perfil,
        esSuperAdmin,
        escenario,
        loading,
        verificandoAcceso,
        setVerificandoAcceso,
        profileError,
        recargarPerfil,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}