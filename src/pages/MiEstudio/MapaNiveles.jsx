import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import BuhoGuia from "../../components/BuhoGuia";
import IslaMapa, { Bosque } from "./IslaMapa";

// puntos: [x, y] en fracción del mapa. deco: [tipo, x, y, escala]
// Si cambias puntos, w o h, cambia también $posiciones en _mapa-niveles.scss
// temas: decoración del búho que se alterna por etapa
const ANCHO = {
  w: 720, h: 960,
  // 12 posiciones en 4 filas de 3, en zigzag (abajo a arriba)
  puntos: [
    [0.2, 0.87], [0.5, 0.85], [0.8, 0.86],
    [0.8, 0.65], [0.5, 0.63], [0.2, 0.64],
    [0.2, 0.42], [0.5, 0.4], [0.8, 0.41],
    [0.8, 0.2], [0.5, 0.18], [0.2, 0.19],
  ],
  deco: [
    ["arbol", 0.04, 0.34, 1], ["arbol", 0.01, 0.76, 0.9], ["arbol", 0.96, 0.54, 1.1], ["arbol", 0.97, 0.93, 1],
    ["arbol", 0.97, 0.14, 0.8], ["arbusto", 0.03, 0.54, 1], ["arbusto", 0.96, 0.31, 1], ["arbusto", 0.63, 0.94, 0.9],
    ["roca", 0.36, 0.94, 1], ["roca", 0.97, 0.74, 1], ["roca", 0.04, 0.14, 0.9],
    ["farol", 0.34, 0.76, 1], ["farol", 0.66, 0.31, 1], ["libros", 0.65, 0.535], ["tocon", 0.35, 0.305],
  ],
  temas: [
    [["libroAbierto", 0.36, 0.09, 1.1], ["pluma", 0.36, 0.53, 1.1], ["libro", 0.66, 0.755, 1.1], ["estrellas", 0.64, 0.09, 1.1]],
    [["nido", 0.5, 0.755, 1.1], ["cartel", 0.64, 0.09, 1.1], ["pluma", 0.5, 0.31, 1.1], ["seta", 0.5, 0.94, 1.1]],
    [["pergamino", 0.5, 0.525, 1.1], ["lapiz", 0.36, 0.09, 1.1], ["estrellas", 0.5, 0.31, 1.1], ["cartel", 0.66, 0.755, 1.1]],
  ],
};
const ALTO = {
  w: 440, h: 1160,
  // 12 posiciones en 6 filas de 2, en zigzag (abajo a arriba)
  puntos: [
    [0.27, 0.9], [0.72, 0.9],
    [0.72, 0.75], [0.27, 0.75],
    [0.27, 0.6], [0.72, 0.6],
    [0.72, 0.45], [0.27, 0.45],
    [0.27, 0.3], [0.72, 0.3],
    [0.72, 0.16], [0.27, 0.16],
  ],
  deco: [
    ["arbol", 0.11, 0.255, 0.6], ["arbol", 0.89, 0.405, 0.6], ["arbol", 0.11, 0.555, 0.6], ["arbol", 0.89, 0.705, 0.6],
    ["arbol", 0.11, 0.855, 0.6],
    ["arbusto", 0.48, 0.13, 0.7], ["arbusto", 0.9, 0.64, 0.7], ["arbusto", 0.11, 0.4, 0.7], ["roca", 0.5, 0.955, 0.8],
    ["roca", 0.1, 0.56, 0.7], ["farol", 0.5, 0.68, 0.8], ["libros", 0.5, 0.53], ["tocon", 0.5, 0.375],
  ],
  temas: [
    [
      ["libroAbierto", 0.56, 0.11, 0.75],
      ["pluma", 0.416, 0.729, 0.75],
      ["libro", 0.795, 0.513, 0.75],
    ],
    [
      ["nido", 0.9, 0.215, 0.75],
      ["cartel", 0.108, 0.24, 0.75],
      ["pluma", 0.08, 0.785, 0.75],
    ],
    [
      ["pergamino", 0.5, 0.765, 0.75],
      ["lapiz", 0.5, 0.575, 0.75],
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

// Reparte parejo: 52 niveles dan 11, 11, 10, 10, 10 (nunca sobra uno solo)
export function repartirEnBloques(total, max) {
  const cantidad = Math.max(1, Math.ceil(total / max));
  const base = Math.floor(total / cantidad);
  const extra = total % cantidad;
  let inicio = 0;
  return Array.from({ length: cantidad }, (_, i) => {
    const bloque = { inicio, fin: inicio + base + (i < extra ? 1 : 0) };
    inicio = bloque.fin;
    return bloque;
  });
}

export function useAngosto() {
  const consulta = "(max-width: 768px)";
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
  const angosto = useAngosto();
  const diseno = angosto ? ALTO : ANCHO;
  const { w, h } = diseno;
  const puntos = diseno.puntos.slice(0, niveles.length);
  const [camino, losas] = puntos.length
    ? sendero(puntos.map(([x, y]) => [x * w, y * h]))
    : ["", []];
  const elegido = niveles.find((n) => n.index === seleccionado);
  const scrollRef = useRef(null);
  const hayAntes = etapa > 0;
  const hayDespues = etapa < totalEtapas - 1;

  // Cada grupo de 12 empieza en su primer nivel (abajo del todo)
  useLayoutEffect(() => {
    const caja = scrollRef.current;
    if (caja) caja.scrollTop = caja.scrollHeight;
  }, [etapa]);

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

  // Tramo de sendero bajo cada flecha: sentido -1 sube, 1 baja
  const ramal = ([x, y], sentido) => ({
    d: ` M${[x * w, y * h]} v${sentido * 100}`,
    losas: [40, 70].map((k) => [x * w, y * h + sentido * k]),
  });
  const ramales = [
    hayDespues && puntos.length && ramal(puntos[puntos.length - 1], -1),
    hayAntes && puntos.length && ramal(puntos[0], 1),
  ].filter(Boolean);

  // Letrero de madera con la flecha tallada; va en el flujo, antes o después del mapa
  const placa = (destino, modificador, etiqueta, trazo) => (
    <button
      type="button"
      className={`mapa__placa mapa__placa--${modificador}`}
      aria-label={etiqueta}
      onClick={(e) => {
        e.stopPropagation();
        onEtapa(destino);
      }}
    >
      <svg viewBox="0 0 96 84" aria-hidden="true">
        <ellipse className="mapa__placa-sombra" cx="52" cy="77" rx="42" ry="7" />
        <path className="mapa__placa-poste" d="M18 48H30L29 78H19ZM66 48H78L77 78H67Z" />
        <path className="mapa__placa-canto" d="M6 12L90 7L93 60L4 64Z" />
        <path className="mapa__placa-tabla" d="M6 8L90 3L93 53L4 57Z" />
        <path className="mapa__placa-veta" d="M8 23L32 22M64 20L89 19M7 42L24 41M70 39L90 38" />
        <path className="mapa__placa-flecha" d={trazo} />
        <path className="mapa__placa-pasto" d="M10 80Q12 72 9 68Q17 71 18 78Q20 68 25 65Q25 73 24 78Q28 71 34 71Q29 75 29 80Z" />
        <path className="mapa__placa-piedra" d="M67 80L70 73L80 71L87 76L85 81Z" />
      </svg>
    </button>
  );
  const conEstrellas = mostrarEstrellas && niveles[0]?.estrellas > 0;

  return (
    <div className="mapa" onClick={onCerrar}>
      <div className="map-stage">
        <div className="map-scroll" ref={scrollRef}>
          <div className={`map-world ${className}`}>
            <Bosque />
            <div className={`mapa__ruta mapa__ruta--${angosto ? "alto" : "ancho"} ${hayAntes ? "" : "mapa__ruta--inicio"} ${hayDespues ? "" : `mapa__ruta--fin-${niveles.length}`}`}>
            {hayDespues &&
              placa(etapa + 1, `arriba mapa__placa--nivel-${niveles.length}`, "Siguiente bloque",
                "M48 11L68 29H57V48H39V29H28Z")}
            <div className="mapa__mundo">
              <IslaMapa w={w} h={h} camino={camino + ramales.map((r) => r.d).join("")} losas={[...losas, ...ramales.flatMap((r) => r.losas)]} deco={[...diseno.deco, ...diseno.temas[etapa % diseno.temas.length]]} />

            {niveles.map((n, i) => {
              // Respaldo: nunca debe romperse si hay más temas que posiciones.
              const [x] = puntos[i] ?? [0.5];
              const conBuho = elegido ? elegido === n : n.actual;
              return (
                <div key={n.index} className={`mapa__nivel mapa__nivel--${i + 1} ${elegido === n ? "mapa__nivel--elegido" : ""}`}>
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
            {hayAntes &&
              placa(etapa - 1, conEstrellas ? "abajo mapa__placa--baja" : "abajo",
                "Bloque anterior", "M48 49L28 31H39V12H57V31H68Z")}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}