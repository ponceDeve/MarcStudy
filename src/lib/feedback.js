// Guarda reportes y consultas en Firestore (colección "reportes").
// Requiere la regla "reportes" de firestore.rules publicada en Firebase.
import {
  getFirestore,
  collection,
  doc,
  setDoc,
  serverTimestamp,
} from "firebase/firestore/lite";
import { auth, asegurarSesion } from "./firebase";

const base = getFirestore(auth.app);

// Un mismo id por borrador: reintentar no crea un segundo reporte.
export const nuevoIdReporte = () => doc(collection(base, "reportes")).id;

export async function enviarReporte(id, { tipo, asunto, descripcion, correo }) {
  await asegurarSesion();
  await setDoc(doc(base, "reportes", id), {
    tipo,
    asunto,
    descripcion,
    correo,
    version: __APP_VERSION__,
    creado: serverTimestamp(),
  });
}
