// Descarga oculta.
//
// Mientras no se cobre (EXIGIR_LICENCIA = false), el botón de descargar la app
// no se muestra. Se desbloquea haciendo, en Inicio, estos clics seguidos (en
// cualquier orden):
//   - 3 clics en el título   «Aprende y domina cada tema»
//   - 4 clics en el título   «temas recomendados»
//   - 5 clics en el trofeo   de «Qué encontrarás en MarcStudy»
// Al completar los tres, el botón aparece durante 60 segundos y luego se oculta
// otra vez. No se guarda nada (ni en localStorage): al recargar la página
// vuelve a estar oculto y los clics se empiezan de cero. Cuando se active el
// cobro (EXIGIR_LICENCIA = true) el botón es público y nada de esto hace efecto.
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
const VISIBLE_MS = 60 * 1000; // tiempo que queda visible el botón tras desbloquearlo

let visibleHasta = 0; // hasta cuándo se muestra (0 = oculto)
let temporizador = null;
const oyentes = new Set();
const hechos = new Set(); // objetivos completados (solo en memoria)
const cuentas = {}; // clave -> { n, ultimo }

function avisar() {
  oyentes.forEach((fn) => fn());
}

function mostrarUnRato() {
  visibleHasta = Date.now() + VISIBLE_MS;
  hechos.clear();
  for (const k of Object.keys(cuentas)) delete cuentas[k];
  avisar();
  clearTimeout(temporizador);
  temporizador = setTimeout(() => {
    visibleHasta = 0;
    avisar(); // se vuelve a ocultar, sin dejar rastro
  }, VISIBLE_MS);
}

// ¿Está oculta la descarga? (para código que no es un componente)
export function descargaOculta() {
  return !EXIGIR_LICENCIA && !(visibleHasta > Date.now());
}

// Igual, para componentes: se vuelven a dibujar al desbloquear o al ocultarse.
export function useDescargaOculta() {
  return useSyncExternalStore(
    (fn) => {
      oyentes.add(fn);
      return () => oyentes.delete(fn);
    },
    descargaOculta
  );
}

function registrarClic(objetivo) {
  const ahora = Date.now();
  const c = cuentas[objetivo.clave] || { n: 0, ultimo: 0 };
  c.n = ahora - c.ultimo > PAUSA_MAX_MS ? 1 : c.n + 1;
  c.ultimo = ahora;
  cuentas[objetivo.clave] = c;
  if (c.n >= objetivo.clics) hechos.add(objetivo.clave);
  if (OBJETIVOS.every((o) => hechos.has(o.clave))) mostrarUnRato();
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
