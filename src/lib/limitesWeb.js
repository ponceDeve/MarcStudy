// Límites de la versión web. El APK (Android) y el EXE (Windows) no tienen
// ninguno: ahí todo es ilimitado.
//
// Son límites "blandos": se guardan en el navegador, así que quien borra los
// datos del sitio o usa incógnito los reinicia. Sirven para empujar a la
// mayoría de la gente a instalar la app, no para frenar a todos.
import { useSyncExternalStore } from "react";
import { Capacitor } from "@capacitor/core";

// Pon aquí los enlaces de descarga cuando los tengas. Si uno está vacío, el
// aviso sale sin botón para ese dispositivo.
export const URL_APK = "https://github.com/poncedeve/MarcStudy/releases/latest/download/MarcStudy.apk"; // para celulares Android
export const URL_EXE = "https://github.com/poncedeve/MarcStudy/releases/latest/download/MarcStudy.exe"; // para computadoras con Windows

// Cuántas veces se puede usar en la web una función que sí está disponible.
export const LIMITES = {
  duelo: 5, // partidas multijugador
};

// Funciones que en la web NO están y solo existen en el APK y el EXE.
// Para reservar otra función a la app: agrégala aquí y, en el lugar donde se
// activa, empieza con:  if (!puedeUsarFuncion("nombre")) return;
const TEXTOS_SOLO_APP = {
  musica: "La música de fondo solo está disponible en la app.",
};

// true en el APK (Capacitor) y en el EXE (Electron).
export function esAppInstalada() {
  try {
    if (Capacitor.isNativePlatform()) return true;
    return /Electron/i.test(navigator.userAgent);
  } catch {
    return false;
  }
}

// Qué descarga ofrecer según el dispositivo que abre la web:
// celular Android -> APK, computadora con Windows -> EXE, otro -> nada.
export function opcionDescarga() {
  const ua = typeof navigator !== "undefined" ? navigator.userAgent : "";
  if (/Android/i.test(ua)) {
    return URL_APK ? { url: URL_APK, texto: "Descargar para Android" } : null;
  }
  if (/Windows/i.test(ua)) {
    return URL_EXE ? { url: URL_EXE, texto: "Descargar para Windows" } : null;
  }
  return null;
}

// Se guarda la lista de identificadores ya contados (no un simple número)
// para que un mismo uso no se cuente dos veces.
const CLAVES = { duelo: "duelo_partidasContadas" };
const clave = (funcion) => CLAVES[funcion] || `limiteWeb_${funcion}`;

function leer(funcion) {
  try {
    const lista = JSON.parse(localStorage.getItem(clave(funcion)) || "[]");
    return Array.isArray(lista) ? lista : [];
  } catch {
    return [];
  }
}

export function yaContada(funcion, id) {
  return leer(funcion).includes(id);
}

export function restantes(funcion) {
  if (esAppInstalada()) return Infinity;
  return Math.max(0, LIMITES[funcion] - leer(funcion).length);
}

export function hayCupo(funcion) {
  return restantes(funcion) > 0;
}

export function registrar(funcion, id) {
  if (!id || esAppInstalada()) return;
  const lista = leer(funcion);
  if (lista.includes(id)) return;
  try {
    localStorage.setItem(clave(funcion), JSON.stringify([...lista, id]));
  } catch {
    /* sin almacenamiento: no se puede contar */
  }
}

// ---------- Aviso de "solo en la app" ----------
// El aviso vive fuera de React para poder pedirlo desde cualquier archivo
// (por ejemplo desde la música, que tampoco es un componente). Lo dibuja
// AvisoAppGlobal.jsx, que está una sola vez en App.jsx.
let textoAviso = null;
const oyentesAviso = new Set();

function avisarCambio() {
  oyentesAviso.forEach((fn) => fn());
}

// true si la función se puede usar. En la web devuelve false y abre el aviso.
export function puedeUsarFuncion(funcion) {
  if (esAppInstalada()) return true;
  textoAviso =
    TEXTOS_SOLO_APP[funcion] || "Esta función solo está disponible en la app.";
  avisarCambio();
  return false;
}

export function cerrarAvisoApp() {
  textoAviso = null;
  avisarCambio();
}

export function useAvisoApp() {
  return useSyncExternalStore(
    (fn) => {
      oyentesAviso.add(fn);
      return () => oyentesAviso.delete(fn);
    },
    () => textoAviso
  );
}
