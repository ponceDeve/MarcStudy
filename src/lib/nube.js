// Guarda el progreso en la cuenta de Google (Firebase Auth + Firestore).
// Un solo documento por usuario: usuarios/{uid} = { datos, marca }.
import {
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithCredential,
  signInWithPopup,
  signOut,
} from "firebase/auth";
import { getFirestore, doc, getDoc, runTransaction } from "firebase/firestore/lite";
import { auth } from "./firebase";
import { leerDatosPropios, aplicarRespaldo } from "./respaldo";

const META = "firebaseNube_meta"; // empieza con "firebase": no viaja en el respaldo
const CADA = 10 * 60 * 1000;
const MAXIMO = 500000; // caracteres; Firestore admite 1 MiB por documento
const base = getFirestore(auth.app);
const referencia = (uid) => doc(base, "usuarios", uid);

let estado = { usuario: null, conflicto: null, error: "" };
const oyentes = new Set();
function cambiar(parte) {
  estado = { ...estado, ...parte };
  oyentes.forEach((fn) => fn());
}
export const leerNube = () => estado;
export function suscribirNube(fn) {
  oyentes.add(fn);
  return () => oyentes.delete(fn);
}

const textoLocal = () =>
  JSON.stringify(leerDatosPropios().sort(([a], [b]) => a.localeCompare(b)));
function huella(t) {
  let h = 5381;
  for (let i = 0; i < t.length; i++) h = ((h * 33) ^ t.charCodeAt(i)) >>> 0;
  return `${t.length}:${h}`;
}
function leerMeta() {
  try {
    return JSON.parse(localStorage.getItem(META)) || {};
  } catch {
    return {};
  }
}
const guardarMeta = (uid, marca, texto) =>
  localStorage.setItem(META, JSON.stringify({ uid, marca, huella: huella(texto) }));

function bajar(uid, nube) {
  aplicarRespaldo({ datos: JSON.parse(nube.datos) });
  guardarMeta(uid, nube.marca, textoLocal());
  window.location.reload(); // para que las pantallas lean los datos nuevos
}

// Sube lo de este equipo, salvo que la cuenta haya cambiado desde otro lado.
async function subir(uid, forzar = false) {
  const texto = textoLocal();
  if (texto.length > MAXIMO) throw new Error("El progreso es demasiado grande para guardarlo.");
  const meta = leerMeta();
  const marca = Date.now();
  const otra = await runTransaction(base, async (t) => {
    const actual = await t.get(referencia(uid));
    if (!forzar && actual.exists() && actual.data().marca !== meta.marca) return actual.data();
    t.set(referencia(uid), { datos: texto, marca });
    return null;
  });
  if (otra) cambiar({ conflicto: otra });
  else guardarMeta(uid, marca, texto);
}

export async function sincronizar() {
  const uid = estado.usuario?.uid;
  if (!uid || estado.conflicto) return;
  const meta = leerMeta();
  if (meta.uid !== uid || meta.huella === huella(textoLocal())) return;
  try {
    await subir(uid);
    cambiar({ error: "" });
  } catch (e) {
    cambiar({ error: "No se pudo guardar en la cuenta. Se intentará de nuevo." });
    console.warn(e);
  }
}

// Al abrir o al iniciar sesión: decide si bajar, subir o preguntar.
async function revisar(uid) {
  const foto = await getDoc(referencia(uid));
  if (!foto.exists()) return subir(uid, true);
  const nube = foto.data();
  const meta = leerMeta();
  const texto = textoLocal();
  const propia = meta.uid === uid;
  const localCambio = meta.huella !== huella(texto);
  if (propia && nube.marca === meta.marca) return localCambio ? subir(uid) : null;
  if (nube.datos === texto) return guardarMeta(uid, nube.marca, texto);
  if (propia && !localCambio) return bajar(uid, nube);
  cambiar({ conflicto: nube });
}

export async function resolverConflicto(usarCuenta) {
  const { usuario, conflicto } = estado;
  if (!usuario || !conflicto) return;
  try {
    if (usarCuenta) bajar(usuario.uid, conflicto);
    else await subir(usuario.uid, true);
    cambiar({ conflicto: null, error: "" });
  } catch (e) {
    cambiar({ error: "No se pudo completar. Inténtalo de nuevo." });
    console.warn(e);
  }
}

export async function entrarConGoogle() {
  cambiar({ error: "" });
  try {
    // En Windows (Electron) se entra por el navegador del sistema; en la web, con ventana.
    if (window.marcstudy?.loginGoogle) {
      const { idToken, error } = await window.marcstudy.loginGoogle();
      if (error === "cancelado") return;
      if (error) throw new Error(error);
      await signInWithCredential(auth, GoogleAuthProvider.credential(idToken));
    } else {
      await signInWithPopup(auth, new GoogleAuthProvider());
    }
  } catch (e) {
    if (!/popup-closed|cancelled-popup/.test(e?.code || "")) {
      cambiar({ error: `No se pudo iniciar sesión con Google (${e?.code || e?.message}).` });
      console.warn(e);
    }
  }
}

export async function salirDeGoogle() {
  await sincronizar();
  await signOut(auth);
}

export function iniciarNube() {
  onAuthStateChanged(auth, (u) => {
    const usuario = u && !u.isAnonymous ? u : null;
    cambiar({ usuario, conflicto: null, error: "" });
    if (usuario) {
      revisar(usuario.uid).catch((e) => {
        cambiar({ error: "No se pudo leer tu cuenta. Revisa tu conexión." });
        console.warn(e);
      });
    }
  });
  setInterval(sincronizar, CADA);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") sincronizar();
  });
}