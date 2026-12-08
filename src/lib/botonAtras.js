// Botón "atrás" del celular. En la web y el .exe no hace nada.
import { useEffect, useRef } from "react";
import { Capacitor } from "@capacitor/core";
import { App } from "@capacitor/app";

const BOTONES =
  '.modal-close, .modal-close-x, .levels-modal__cerrar, [aria-label^="Cerrar"], [aria-label^="Volver"]';

// ¿El botón se ve y no está tapado por otra cosa?
function estaAlFrente(el) {
  const r = el.getBoundingClientRect();
  if (!r.width || !r.height) return false;
  return el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2));
}

function atras() {
  // 1. Cerrar la ventana que esté encima
  const boton = [...document.querySelectorAll(BOTONES)].reverse().find(estaAlFrente);
  if (boton) return boton.click();

  // 2. Buscadores y otras ventanas que se cierran con Escape
  const escape = new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true });
  if (!(document.activeElement || document.body).dispatchEvent(escape)) return;

  // 3. Dejar que la pantalla actual decida
  if (!window.dispatchEvent(new CustomEvent("app:atras", { cancelable: true }))) return;

  // 4. Volver a la pantalla anterior, o minimizar si ya está en inicio
  if (window.location.pathname !== "/") {
    if (window.history.state?.idx > 0) window.history.back();
    else window.location.replace("/");
    return;
  }
  App.minimizeApp();
}

if (Capacitor.isNativePlatform()) App.addListener("backButton", atras);

export function useBotonAtras(manejar) {
  const ref = useRef(manejar);
  useEffect(() => {
    ref.current = manejar;
  });
  useEffect(() => {
    const escuchar = (e) => {
      if (ref.current()) e.preventDefault();
    };
    window.addEventListener("app:atras", escuchar);
    return () => window.removeEventListener("app:atras", escuchar);
  }, []);
}
