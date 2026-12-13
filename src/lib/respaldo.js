// Exportar e importar el progreso como archivo .json.
import { Capacitor } from "@capacitor/core";
import { fechaHoy } from "./repasoStorage";

// Nunca viajan: la licencia (es por dispositivo), permisos, sesión de
// Firebase, límites de uso y el cronómetro que está corriendo.
const EXCLUIDAS = [
  /^licencia_/,
  /^firebase/,
  /^marcstudy_permiso/,
  /^duelo_partidasContadas$/,
  /^limiteWeb_/,
  /^mi_estudio_pomodoro_(compartido|retorno)$/,
];
const viaja = (clave) => !EXCLUIDAS.some((r) => r.test(clave));
const clavesPropias = () => Object.keys(localStorage).filter(viaja);

// Devuelve "compartido", "descargado" o "cancelado".
export async function exportarProgreso() {
  const datos = {};
  clavesPropias().forEach((k) => (datos[k] = localStorage.getItem(k)));
  const texto = JSON.stringify({ app: "MarcStudy", version: 1, fecha: fechaHoy(), datos });
  const nombre = `marcstudy-progreso-${fechaHoy()}.json`;

  // El WebView de Android no descarga archivos: se guarda y se comparte.
  if (Capacitor.isNativePlatform()) {
    const { Filesystem, Directory, Encoding } = await import("@capacitor/filesystem");
    const { Share } = await import("@capacitor/share");
    const { uri } = await Filesystem.writeFile({
      path: nombre,
      data: texto,
      directory: Directory.Cache,
      encoding: Encoding.UTF8,
    });
    try {
      await Share.share({ title: nombre, files: [uri] });
    } catch (e) {
      if (/cancel/i.test(e?.message || "")) return "cancelado";
      throw e;
    }
    return "compartido";
  }

  const url = URL.createObjectURL(new Blob([texto], { type: "application/json" }));
  const enlace = document.createElement("a");
  enlace.href = url;
  enlace.download = nombre;
  enlace.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return "descargado";
}

// Lee y valida el archivo sin cambiar nada todavía.
export async function leerRespaldo(archivo) {
  let contenido;
  try {
    contenido = JSON.parse(await archivo.text());
  } catch {
    throw new Error("Ese archivo no se puede leer. Elige el .json que exportaste desde MarcStudy.");
  }
  const datos = Object.entries(contenido?.datos || {}).filter(
    ([k, v]) => viaja(k) && typeof v === "string"
  );
  if (contenido?.app !== "MarcStudy" || datos.length === 0) {
    throw new Error("Ese archivo no es un respaldo de MarcStudy.");
  }
  return { fecha: contenido.fecha, datos };
}

// Reemplaza el progreso de este equipo. Si algo falla, deja todo como estaba.
export function aplicarRespaldo({ datos }) {
  const anterior = clavesPropias().map((k) => [k, localStorage.getItem(k)]);
  const escribir = (entradas) => {
    clavesPropias().forEach((k) => localStorage.removeItem(k));
    entradas.forEach(([k, v]) => localStorage.setItem(k, v));
  };
  try {
    escribir(datos);
  } catch {
    escribir(anterior);
    throw new Error("No hay espacio suficiente. Tu progreso actual no se modificó.");
  }
}
