import { useSyncExternalStore } from "react";
import { APP_PAGO } from "./plataforma";
import { puedeUsarFuncion } from "./limitesWeb";
// Música de fondo global: vive fuera de React, así que sigue sonando
// al cambiar de página (Pomodoro, Repaso, etc.) sin reiniciarse.
let audio = null;
let encendida = false;
const oyentes = new Set();
function obtenerAudio() {
  if (!audio) {
    audio = new Audio(`${import.meta.env.BASE_URL}sonidos/Steady_North.opus`);
    audio.loop = true;
    audio.volume = 0.35;
  }
  return audio;
}
function avisar() {
  oyentes.forEach((fn) => fn());
}
export function alternarMusica() {
  // Encender la música es una función reservada a la app; apagarla siempre se puede.
  if (!APP_PAGO) return;
  // Sin licencia activada se abre el aviso para activarla; apagar siempre se puede.
  if (!encendida && !puedeUsarFuncion("musica")) return;
  const a = obtenerAudio();
  encendida = !encendida;
  if (encendida) {
    const r = a.play();
    if (r && typeof r.catch === "function") {
      r.catch(() => {
        encendida = false;
        avisar();
      });
    }
  } else {
    a.pause();
  }
  avisar();
}
function suscribir(fn) {
  oyentes.add(fn);
  return () => oyentes.delete(fn);
}
export function useMusicaFondo() {
  const musicaOn = useSyncExternalStore(suscribir, () => encendida);
  return { musicaOn, alternarMusica };
}