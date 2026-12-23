// Exportar e importar el progreso como un .html visual (gráficos legibles en
// cualquier navegador). Los datos van dentro, en un bloque oculto, para que
// el mismo archivo se pueda importar. También se aceptan los .json anteriores.
import { Capacitor } from "@capacitor/core";
import { fechaHoy } from "./repasoStorage";
import { calcularEstadisticas, formatearMinutos } from "./estadisticas";
import { leerHistorial } from "./historialSimulacros";
import { construirReporte } from "./reporteHtml";

// Versión 1: cada valor era un texto. Versión 2: los valores JSON van desglosados.
const VERSION = 2;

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

// Si el texto guardado es un objeto o una lista JSON, lo devuelve ya leído.
// Los textos sueltos (y números, booleanos, null) se quedan tal cual.
function valorLegible(texto) {
  try {
    const v = JSON.parse(texto);
    return v !== null && typeof v === "object" ? v : texto;
  } catch {
    return texto;
  }
}

// El nombre lo guarda el hook useLocalStorage como texto JSON.
function leerNombreUsuario() {
  try {
    const n = JSON.parse(localStorage.getItem("miEstudio_nombreUsuario"));
    return typeof n === "string" && n.trim() ? n.trim() : "";
  } catch {
    return "";
  }
}

// Lo que se guarda en la cuenta: lo mismo que viaja en el respaldo.
export const leerDatosPropios = () => clavesPropias().map((k) => [k, localStorage.getItem(k)]);

// Devuelve "compartido", "descargado" o "cancelado".
export async function exportarProgreso() {
  const datos = {};
  clavesPropias().forEach((k) => {
    const valor = localStorage.getItem(k);
    if (valor !== null) datos[k] = valorLegible(valor);
  });
  const fecha = fechaHoy();
  // "<" se escribe como \u003c para que el bloque no pueda cerrarse antes de tiempo.
  const json = JSON.stringify({ app: "MarcStudy", version: VERSION, fecha, datos })
    .replace(/</g, "\\u003c");
  const texto = construirReporte({
    e: calcularEstadisticas(),
    simulacros: leerHistorial(),
    fecha,
    json,
    nombre: leerNombreUsuario(),
  });
  const nombre = `marcstudy-progreso-${fecha}.html`;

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

  const url = URL.createObjectURL(new Blob([texto], { type: "text/html" }));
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
    const texto = await archivo.text();
    const bloque = texto.match(/<script[^>]*id="marcstudy-respaldo"[^>]*>([\s\S]*?)<\/script>/);
    contenido = JSON.parse(bloque ? bloque[1] : texto);
  } catch {
    throw new Error("Ese archivo no se puede leer. Elige el .html que exportaste desde MarcStudy.");
  }
  // Los valores desglosados vuelven a ser texto, como se guardan en localStorage.
  const datos = Object.entries(contenido?.datos || {})
    .filter(([k, v]) => viaja(k) && (typeof v === "string" || (v !== null && typeof v === "object")))
    .map(([k, v]) => [k, typeof v === "string" ? v : JSON.stringify(v)]);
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
