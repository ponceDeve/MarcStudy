// Avisos de repaso en el EXE (Windows, Electron). En el APK no hace nada:
// allí se usa utils/notificaciones.js (Capacitor).
// La lista la calcula lib/avisosRepaso.js y se envía a electron/recordatorios.cjs.
import { calcularAvisosRepaso } from "../lib/avisosRepaso";

const CADA_MS = 10 * 60 * 1000; // se vuelve a enviar cada 10 min

function esElectronConApi() {
  return /Electron/i.test(navigator.userAgent) && !!window.electronAPI?.sincronizarRepasos;
}

export function sincronizarAvisosEscritorio() {
  if (!esElectronConApi()) return;
  window.electronAPI.sincronizarRepasos(calcularAvisosRepaso());
}

// Llamar una vez al arrancar la app. Devuelve la función para detenerlo.
export function iniciarAvisosEscritorio() {
  if (!esElectronConApi()) return () => {};

  sincronizarAvisosEscritorio();
  const alEnfocar = () => sincronizarAvisosEscritorio();
  window.addEventListener("focus", alEnfocar);
  const intervalo = setInterval(sincronizarAvisosEscritorio, CADA_MS);

  // Al tocar un aviso en Windows, abrir la pantalla de repasos (igual que en Android).
  window.electronAPI.onNavegar?.((ruta) => {
    const base = import.meta.env.BASE_URL.replace(/\/$/, "");
    window.history.pushState({}, "", base + ruta);
    window.dispatchEvent(new PopStateEvent("popstate"));
  });

  return () => {
    window.removeEventListener("focus", alEnfocar);
    clearInterval(intervalo);
  };
}
