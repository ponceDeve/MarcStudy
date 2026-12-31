import React, { useEffect, useState } from "react";
import BuhoGuia from "../../components/BuhoGuia";
import IslaMapa, { Bosque } from "./IslaMapa";

// puntos: [x, y] en fracción del mapa. deco: [tipo, x, y, escala]
// temas: decoración del búho que se alterna por etapa
const ANCHO = {
  w: 1200, h: 720,
  puntos: [
    [0.16, 0.81], [0.38, 0.78], [0.62, 0.8], [0.84, 0.77],
    [0.84, 0.54], [0.62, 0.52], [0.38, 0.55], [0.16, 0.52],
    [0.16, 0.27], [0.38, 0.25], [0.62, 0.28], [0.84, 0.24],
  ],
  deco: [
    ["arbol", 0.04, 0.36, 1.25], ["arbol", 0.07, 0.17, 0.9], ["arbol", 0.96, 0.39, 1.2], ["arbol", 0.04, 0.72, 1.15],
    ["arbol", 0.96, 0.88, 1.35], ["arbol", 0.5, 0.14, 0.85], ["arbol", 0.94, 0.16, 0.8],
    ["arbusto", 0.14, 0.62, 1], ["arbusto", 0.84, 0.64, 1.1], ["arbusto", 0.5, 0.92, 1], ["arbusto", 0.57, 0.14, 0.8],
    ["roca", 0.27, 0.93, 1], ["roca", 0.89, 0.54, 1.2], ["roca", 0.56, 0.66, 0.8], ["roca", 0.27, 0.12, 0.9],
    ["farol", 0.27, 0.68, 1], ["farol", 0.73, 0.42, 1], ["libros", 0.48, 0.66], ["tocon", 0.46, 0.4],
  ],
  temas: [
    [
      ["libroAbierto", 0.377, 0.11, 1.15],
      ["pluma", 0.083, 0.543, 1.15],
      ["libro", 0.86, 0.898, 1.15],
      ["estrellas", 0.549, 0.898, 1.15],
    ],
    [
      ["nido", 0.447, 0.694, 1.15],
      ["cartel", 0.75, 0.179, 1.15],
      ["pluma", 0.063, 0.461, 1.15],
      ["seta", 0.881, 0.884, 1.15],
    ],
    [
      ["pergamino", 0.685, 0.712, 1.15],
      ["lapiz", 0.313, 0.467, 1.15],
      ["estrellas", 0.874, 0.408, 1.15],
      ["cartel", 0.103, 0.708, 1.15],
    ],
  ],
};
const ALTO = {
  w: 440, h: 760,
  puntos: [
    [0.27, 0.86], [0.72, 0.82], [0.72, 0.65], [0.28, 0.62],
    [0.28, 0.44], [0.72, 0.41], [0.72, 0.23], [0.28, 0.2],
  ],
  deco: [
    ["arbol", 0.14, 0.19, 0.75], ["arbol", 0.87, 0.39, 0.7], ["arbol", 0.12, 0.66, 0.75], ["arbol", 0.83, 0.88, 0.75],
    ["arbusto", 0.48, 0.13, 0.7], ["arbusto", 0.9, 0.64, 0.7], ["arbusto", 0.11, 0.4, 0.7], ["roca", 0.55, 0.9, 0.8],
    ["roca", 0.1, 0.56, 0.7], ["farol", 0.5, 0.74, 0.8], ["libros", 0.5, 0.53], ["tocon", 0.5, 0.31],
  ],
  temas: [
    [
      ["libroAbierto", 0.377, 0.11, 0.75],
      ["pluma", 0.416, 0.729, 0.75],
      ["libro", 0.795, 0.513, 0.75],
    ],
    [
      ["nido", 0.839, 0.185, 0.75],
      ["cartel", 0.108, 0.24, 0.75],
      ["pluma", 0.17, 0.763, 0.75],
    ],
    [
      ["pergamino", 0.703, 0.735, 0.75],
      ["lapiz", 0.698, 0.557, 0.75],
      ["estrellas", 0.898, 0.247, 0.75],
    ],
  ],
};

// Sendero suave (Catmull-Rom) y puntos a lo largo de él para las losas
function sendero(p) {
  let d = `M${p[0]}`;
  const losas = [];
  for (let i = 0; i < p.length - 1; i++) {
    const [a, b, c, e] = [p[i - 1] || p[i], p[i], p[i + 1], p[i + 2] || p[i + 1]];
    const c1 = [b[0] + (c[0] - a[0]) / 4, b[1] + (c[1] - a[1]) / 4];
    const c2 = [c[0] - (e[0] - b[0]) / 4, c[1] - (e[1] - b[1]) / 4];
    d += ` C${c1} ${c2} ${c}`;
    const n = Math.round(Math.hypot(c[0] - b[0], c[1] - b[1]) / 30);
    for (let k = 1; k < n; k++) {
      const t = k / n, u = 1 - t;
      losas.push([0, 1].map((j) => u * u * u * b[j] + 3 * u * u * t * c1[j] + 3 * u * t * t * c2[j] + t * t * t * c[j]));
    }
  }
  return [d, losas];
}

export function useAngosto() {
  const consulta = "(max-width: 699px)";
  const [angosto, setAngosto] = useState(() => window.matchMedia(consulta).matches);
  useEffect(() => {
    const m = window.matchMedia(consulta);
    const cambiar = () => setAngosto(m.matches);
    m.addEventListener("change", cambiar);
    return () => m.removeEventListener("change", cambiar);
  }, []);
  return angosto;
}

export default function MapaNiveles({
  niveles, seleccionado, mostrarEstrellas, etapa, totalEtapas, onEtapa,
  className = "", onNivel, onCerrar,
}) {
  const diseno = useAngosto() ? ALTO : ANCHO;
  const { w, h } = diseno;
  const puntos = diseno.puntos.slice(0, niveles.length);
  const [camino, losas] = puntos.length
    ? sendero(puntos.map(([x, y]) => [x * w, y * h]))
    : ["", []];
  const elegido = niveles.find((n) => n.index === seleccionado);

  useEffect(() => {
    if (!elegido) return undefined;
    const tecla = (e) => {
      if (e.key !== "Escape") return;
      e.stopPropagation();
      onCerrar();
    };
    window.addEventListener("keydown", tecla, true);
    return () => window.removeEventListener("keydown", tecla, true);
  }, [elegido, onCerrar]);

  const estado = (n) =>
    n.bloqueado ? "bloqueado" : n.actual ? "actual" : n.estrellas > 0 ? "completado" : "disponible";

  return (
    <div className="mapa" onClick={onCerrar}>
      <Bosque />
      {[
        ["antes", etapa - 1, etapa > 0, "Etapa anterior"],
        ["despues", etapa + 1, etapa < totalEtapas - 1, "Etapa siguiente"],
      ].map(([lado, destino, hay, texto]) => hay && (
        <button
          key={lado}
          type="button"
          className={`etapas__btn etapas__btn--${lado}`}
          aria-label={texto}
          title={texto}
          onClick={(e) => {
            e.stopPropagation();
            onEtapa(destino);
          }}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg>
        </button>
      ))}
      <div className={`mapa__mundo ${className}`} style={{ "--rel": w / h, aspectRatio: `${w} / ${h}` }}>
        <IslaMapa w={w} h={h} camino={camino} losas={losas} deco={[...diseno.deco, ...diseno.temas[etapa % diseno.temas.length]]} />

        {niveles.map((n, i) => {
          const [x, y] = puntos[i];
          const conBuho = elegido ? elegido === n : n.actual;
          return (
            <div key={n.index} className="mapa__nivel" style={{ left: `${x * 100}%`, top: `${y * 100}%` }}>
              <button
                type="button"
                className={`mapa__base is-${estado(n)} ${elegido === n ? "is-elegido" : ""}`}
                aria-label={`Nivel ${n.index + 1}, ${n.item.tema}, ${estado(n)}`}
                aria-disabled={n.bloqueado || undefined}
                onClick={(e) => {
                  e.stopPropagation();
                  onNivel(n, e.currentTarget);
                }}
              >
                {n.index + 1}
              </button>
              {mostrarEstrellas && n.estrellas > 0 && (
                <span className="mapa__estrellas" aria-label={`${n.estrellas} de 3 estrellas`}>
                  {[1, 2, 3].map((k) => <span key={k} className={k <= n.estrellas ? "is-activa" : ""}>★</span>)}
                </span>
              )}
              {elegido === n && <span className="mapa__nombre" role="status">{n.item.tema}</span>}
              {conBuho && (
                <span className={`mapa__buho ${x > 0.5 ? "is-derecha" : ""}`}>
                  <BuhoGuia />
                </span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
