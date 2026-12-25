// Qué se puede usar y qué no.
//
// - Web: tiene límites (5 partidas de multijugador) y algunas funciones solo
//   están en la app (por ahora, la música de fondo).
// - APK y EXE sin licencia: se comportan como la web.
// - APK y EXE con licencia activada: todo ilimitado.
//
// Son límites "blandos": se guardan en el dispositivo, así que quien borra los
// datos del sitio o usa incógnito los reinicia. Sirven para empujar a la
// mayoría de la gente a comprar la licencia, no para frenar a todos.
import { useSyncExternalStore } from "react";
import { Capacitor } from "@capacitor/core";
import { URL_APK, URL_EXE, EXIGIR_LICENCIA } from "./configTienda";
import { tieneLicencia } from "./licencia";
import { APP_PAGO } from "./plataforma";

// Cuántas veces se puede usar una función que sí está disponible.
export const LIMITES = {
  duelo: 5, // partidas multijugador
};

// Funciones que solo existen en la app con licencia.
// Para reservar otra función: agrégala aquí y, en el lugar donde se activa,
// empieza con:  if (!puedeUsarFuncion("nombre")) return;
const CON_LICENCIA = EXIGIR_LICENCIA ? " con licencia" : "";
const DONDE = globalThis.window?.marcstudy?.esPruebaStore
  ? "en la versión completa"
  : `en la app${CON_LICENCIA}`;
const TEXTOS_SOLO_APP = {
  musica: `La música de fondo solo está disponible ${DONDE}.`,
  inglesAudio: `Escuchar la pronunciación de la teoría de inglés solo está disponible ${DONDE}.`,
};

// Funciones que se reservan sin avisar: en la web simplemente no están
// (la búsqueda inteligente, por ejemplo, cae al buscador normal).

// true en el APK (Capacitor) y en el EXE (Electron). No dice si pagó.
export function esAppInstalada() {
  try {
    if (Capacitor.isNativePlatform()) return true;
    return /Electron/i.test(navigator.userAgent);
  } catch {
    return false;
  }
}

// true solo en el APK o EXE (compilado con APP_PAGO) con una licencia activada.
export function accesoCompleto() {
  return APP_PAGO && tieneLicencia();
}

// Qué descarga ofrecer según el dispositivo que abre la web:
// celular Android -> APK, computadora con Windows -> EXE, otro -> nada.
export function opcionDescarga() {
  const ua = typeof navigator !== "undefined" ? navigator.userAgent : "";
  if (/Android/i.test(ua)) {
    return URL_APK ? { url: URL_APK, texto: "Descargar para Android" } : null;
  }
  if (/Windows/i.test(ua)) {
    return URL_EXE ? { url: URL_EXE, texto: "Ver en Microsoft Store" } : null;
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
  if (accesoCompleto()) return Infinity;
  return Math.max(0, LIMITES[funcion] - leer(funcion).length);
}

export function hayCupo(funcion) {
  return restantes(funcion) > 0;
}

export function registrar(funcion, id) {
  if (!id || accesoCompleto()) return;
  const lista = leer(funcion);
  if (lista.includes(id)) return;
  try {
    localStorage.setItem(clave(funcion), JSON.stringify([...lista, id]));
  } catch {
    /* sin almacenamiento: no se puede contar */
  }
}

// ---------- Aviso de "solo en la app con licencia" ----------
// El aviso vive fuera de React para poder pedirlo desde cualquier archivo
// (por ejemplo desde la música, que tampoco es un componente). Lo dibuja
// AvisoAppGlobal.jsx, que está una sola vez en App.jsx.
let textoAviso = null;
const oyentesAviso = new Set();

function avisarCambio() {
  oyentesAviso.forEach((fn) => fn());
}

// true si la función se puede usar. Si no, devuelve false y abre el aviso.
export function puedeUsarFuncion(funcion) {
  if (accesoCompleto()) return true;
  textoAviso =
    TEXTOS_SOLO_APP[funcion] || `Esta función solo está disponible ${DONDE}.`;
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

// ---------- Pantalla para escribir la clave de licencia ----------
let activacionAbierta = false;
const oyentesActivacion = new Set();

function avisarActivacion() {
  oyentesActivacion.forEach((fn) => fn());
}

export function abrirActivacion() {
  activacionAbierta = true;
  avisarActivacion();
}

export function cerrarActivacion() {
  activacionAbierta = false;
  avisarActivacion();
}

export function useActivacionAbierta() {
  return useSyncExternalStore(
    (fn) => {
      oyentesActivacion.add(fn);
      return () => oyentesActivacion.delete(fn);
    },
    () => activacionAbierta
  );
}