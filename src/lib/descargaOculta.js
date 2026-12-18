// Descarga oculta.
//
// Mientras no se cobre (EXIGIR_LICENCIA = false), el botón de descargar la app
// no se muestra. Se desbloquea haciendo, en Inicio, estos clics seguidos (en
// cualquier orden):
//   - 3 clics en el título   «Aprende y domina cada tema»
//   - 4 clics en el título   «temas recomendados»
//   - 5 clics en el trofeo   de «Qué encontrarás en MarcStudy»
// Al completar los tres, el botón queda visible en este dispositivo. Cuando se
// active el cobro (EXIGIR_LICENCIA = true) el botón vuelve a ser público y nada
// de esto hace efecto.
import { useSyncExternalStore } from "react";
import { EXIGIR_LICENCIA } from "./configTienda";

// Los elementos se reconocen por su clase CSS. Si alguna se renombra en
// MiEstudioPage.jsx o WelcomeSection.jsx, hay que actualizarla aquí.
const OBJETIVOS = [
  { clave: "titulo", selector: ".mi-estudio__intro-title", clics: 3 },
  { clave: "recomendados", selector: ".mi-estudio__recomendados-title", clics: 4 },
  { clave: "trofeo", selector: ".welcome-section__logros-icon", clics: 5 },
];

const PAUSA_MAX_MS = 1500; // máximo entre un clic y el siguiente para que cuenten como seguidos
const RECORDAR = true; // true: queda desbloqueado en este dispositivo; false: solo hasta cerrar la pestaña o la app
const CLAVE = "descargaDesbloqueada";

const almacen = () => (RECORDAR ? localStorage : sessionStorage);

let desbloqueada = null; // se lee la primera vez que hace falta
const oyentes = new Set();
const hechos = new Set(); // objetivos ya completados (en esta carga de la página)
const cuentas = {}; // clave -> { n, ultimo }

function leerDesbloqueo() {
  if (desbloqueada === null) {
    try {
      desbloqueada = almacen().getItem(CLAVE) === "1";
    } catch {
      desbloqueada = false;
    }
  }
  return desbloqueada;
}

function desbloquear() {
  desbloqueada = true;
  try {
    almacen().setItem(CLAVE, "1");
  } catch {
    /* sin almacenamiento: queda visible hasta recargar */
  }
  oyentes.forEach((fn) => fn());
}

function suscribir(fn) {
  oyentes.add(fn);
  return () => oyentes.delete(fn);
}

// ¿Está oculta la descarga? (para código que no es un componente)
export function descargaOculta() {
  return !EXIGIR_LICENCIA && !leerDesbloqueo();
}

// Igual, para componentes: se vuelven a dibujar cuando se desbloquea.
export function useDescargaOculta() {
  const abierta = useSyncExternalStore(suscribir, leerDesbloqueo);
  return !EXIGIR_LICENCIA && !abierta;
}

function registrarClic(objetivo) {
  const ahora = Date.now();
  const c = cuentas[objetivo.clave] || { n: 0, ultimo: 0 };
  c.n = ahora - c.ultimo > PAUSA_MAX_MS ? 1 : c.n + 1;
  c.ultimo = ahora;
  cuentas[objetivo.clave] = c;
  if (c.n >= objetivo.clics) hechos.add(objetivo.clave);
  if (OBJETIVOS.every((o) => hechos.has(o.clave))) desbloquear();
}

const objetivoDe = (el) =>
  el instanceof Element ? OBJETIVOS.find((o) => el.closest(o.selector)) : undefined;

// Un solo oyente para toda la app (lo activa AvisoAppGlobal). Devuelve la
// función para quitarlo.
export function activarClicsSecretos() {
  if (EXIGIR_LICENCIA) return () => {};

  const alHacerClic = (e) => {
    const o = objetivoDe(e.target);
    if (o) registrarClic(o);
  };
  // Evita que varios clics seguidos seleccionen el texto (se vería resaltado).
  const alPulsar = (e) => {
    if (e.detail > 1 && objetivoDe(e.target)) e.preventDefault();
  };

  document.addEventListener("click", alHacerClic);
  document.addEventListener("mousedown", alPulsar);
  return () => {
    document.removeEventListener("click", alHacerClic);
    document.removeEventListener("mousedown", alPulsar);
  };
}
