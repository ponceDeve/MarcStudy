import React from "react";

/* Paisaje del mapa. Luz desde arriba a la izquierda: sombras abajo a la derecha. */
function azar(semilla) {
  let s = semilla * 9301 + 49297;
  return () => (s = (s * 9301 + 49297) % 233280) / 233280;
}

const VERDES = [["#24573a", "#3c7d4a", "#72ab58"], ["#1f5249", "#2f7a62", "#63ae83"], ["#3f5f27", "#628a32", "#9cbc4c"]];

function contorno(pts) {
  const medio = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const ini = medio(pts[pts.length - 1], pts[0]);
  return pts.reduce((d, p, i) => `${d} Q${p} ${medio(p, pts[(i + 1) % pts.length])}`, `M${ini}`) + "Z";
}

function Follaje({ x, y, r, tono, rnd }) {
  return (
    <g>
      <ellipse cx={x} cy={y} rx={r} ry={r * 0.75} fill={tono[0]} />
      {Array.from({ length: 18 }, (_, i) => {
        const a = rnd() * 6.283, d = Math.sqrt(rnd()) * r * 1.08;
        const px = x + Math.cos(a) * d, py = y + Math.sin(a) * d * 0.75;
        const luz = (px - x + (py - y) * 1.4) / r;
        return <ellipse key={i} cx={px} cy={py} rx={r * 0.3} ry={r * 0.16} fill={tono[luz < -0.4 ? 2 : luz < 0.6 ? 1 : 0]} transform={`rotate(${rnd() * 180} ${px} ${py})`} />;
      })}
    </g>
  );
}

function Arbol({ x, y, s, n }) {
  const rnd = azar(n), tono = VERDES[n % 3];
  const copas = [[-26, -74, 23], [27, -80, 22], [-8, -106, 27], [18, -101, 21], [-20, -91, 20], [2, -79, 25]];
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <ellipse cx="24" cy="6" rx="46" ry="13" fill="#173a20" opacity=".28" />
      <path d="M-15 5Q-6 0-6-14Q-9-38-3-62L4-62Q5-38 8-16Q9-1 17 4Q7 3 3 8Q-3 2-15 5Z" fill="#8a5a36" />
      <path d="M2-62Q5-38 8-16Q9-1 17 4Q7 3 3 8Q6-26 0-62Z" fill="#5d3a22" />
      <path d="M-2-34Q-12-52-27-62M2-42Q14-58 27-66M0-55Q-4-72-8-88M17-61l5-17" stroke="#6b4429" strokeWidth="4.5" strokeLinecap="round" fill="none" />
      <g>
        {copas.map(([cx, cy, r]) => <Follaje key={cx} x={cx} y={cy} r={r} tono={tono} rnd={rnd} />)}
      </g>
    </g>
  );
}

function Arbusto({ x, y, s, n }) {
  const rnd = azar(n + 40), tono = VERDES[(n + 1) % 3];
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <ellipse cx="10" cy="7" rx="32" ry="9" fill="#173a20" opacity=".25" />
      {[[-15, -5, 14], [14, -6, 15], [0, -15, 17]].map(([cx, cy, r]) => <Follaje key={cx} x={cx} y={cy} r={r} tono={tono} rnd={rnd} />)}
      {n % 2 === 0 && [[-10, -14], [8, -21], [17, -6]].map(([cx, cy]) => <circle key={cx} cx={cx} cy={cy} r="2.6" fill="#f4d56a" />)}
    </g>
  );
}

const Roca = ({ x, y, s }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <ellipse cx="9" cy="5" rx="30" ry="8" fill="#173a20" opacity=".28" />
    <path d="M-24 3L-20-11L-6-21L12-18L24-6L22 4L3 8Z" fill="#8b958e" />
    <path d="M-20-11L-6-21L12-18L4-8L-12-6Z" fill="#c3ccc3" />
    <path d="M12-18L24-6L22 4L3 8L4-8Z" fill="#69736f" />
  </g>
);

const Mata = ({ x, y, flor }) => (
  <g transform={`translate(${x} ${y})`}>
    <path d="M-9 0Q-8-7-12-12Q-4-9-3-2Q-2-12 2-17Q3-9 2-2Q5-10 12-12Q7-6 8 0Z" fill="#4f8a43" />
    {flor && <g fill="#fdf8e6"><circle cx="-11" cy="-13" r="3" /><circle cx="3" cy="-18" r="3.4" /><circle cx="12" cy="-12" r="2.6" /></g>}
  </g>
);

const Farol = ({ x, y }) => (
  <g transform={`translate(${x} ${y})`}>
    <ellipse cx="13" cy="3" rx="19" ry="6" fill="#173a20" opacity=".3" />
    <circle cy="-52" r="24" fill="#ffd866" opacity=".35" />
    <path d="M-4 2L-2-42H3L5 2Z" fill="#6b4429" />
    <path d="M-10-62H10L8-42H-8Z" fill="#ffe08a" stroke="#1f5a83" strokeWidth="3" />
    <path d="M-14-62L0-74L14-62Z" fill="#2a6f9e" />
  </g>
);

// Libros apoyados sobre una roca y birrete sobre un tocón
const Libros = ({ x, y }) => (
  <g transform={`translate(${x} ${y})`}>
    <Roca x={0} y={0} s={1.2} />
    <path d="M-17-28L12-31L14-23L-15-20Z" fill="#2a6f9e" /><path d="M-13-36L13-37L14-31L-12-29Z" fill="#e9b949" /><path d="M-15-22L13-25" stroke="#fff" strokeWidth="2" />
  </g>
);
const Tocon = ({ x, y }) => (
  <g transform={`translate(${x} ${y})`}>
    <ellipse cx="10" cy="5" rx="27" ry="8" fill="#173a20" opacity=".28" />
    <path d="M-17 3L-14-19H14L18 4Q0 11-17 3Z" fill="#7a5032" /><ellipse cy="-19" rx="14" ry="6" fill="#d8b47c" />
    <path d="M-20-29L0-38L21-29L0-20Z" fill="#1f2a37" /><path d="M-9-25V-18Q0-13 10-18V-25L0-20Z" fill="#3a4a5c" /><path d="M14-29V-13" stroke="#e9b949" strokeWidth="2.5" />
  </g>
);

// Decoración del búho (varía por etapa). Cada objeto lleva su sombra.
const Objeto = ({ x, y, s, giro = 0, children }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <ellipse cx="5" cy="7" rx="20" ry="5" fill="#173a20" opacity=".25" />
    <g transform={`rotate(${giro})`}>{children}</g>
  </g>
);
const Pluma = ({ n, ...p }) => (
  <Objeto {...p} giro={n % 2 ? -18 : 24}>
    <path d="M-20 5Q-8-13 20-8Q8 8-14 6Z" fill="#4a86b0" /><path d="M-16 5Q-2-2 20-8Q8 8-14 6Z" fill="#2a6f9e" />
    <path d="M-25 8Q-4 0 17-7" stroke="#fdf8e6" strokeWidth="1.8" fill="none" strokeLinecap="round" />
  </Objeto>
);
const Nido = (p) => (
  <Objeto {...p}>
    <path d="M-22-5Q-20 10 0 10Q20 10 22-5Q0 4-22-5Z" fill="#8a5a36" /><ellipse cy="-5" rx="22" ry="7" fill="#6b4429" />
    <g fill="#fdf8e6"><ellipse cx="-7" cy="-8" rx="6" ry="8" /><ellipse cx="6" cy="-7" rx="6" ry="8" /></g>
    <path d="M-22-4Q0 8 22-4M-19 1Q0 10 18 0M-23-7l9 8M23-7l-10 9" stroke="#c9a46e" strokeWidth="2" fill="none" strokeLinecap="round" />
  </Objeto>
);
const LibroAbierto = (p) => (
  <Objeto {...p}>
    <path d="M-24-9Q-12-14 0-8Q12-14 24-9L22 8Q11 3 0 9Q-11 3-22 8Z" fill="#2a6f9e" />
    <path d="M-21-11Q-10-16 0-9V5Q-10-1-19 4Z" fill="#fdf8e6" /><path d="M21-11Q10-16 0-9V5Q10-1 19 4Z" fill="#e6d7b3" />
    <path d="M-16-8l11 2M-16-3l11 2M5-6l11-2M5-1l11-2" stroke="#8b958e" strokeWidth="1.3" />
  </Objeto>
);
const Libro = ({ n, ...p }) => (
  <Objeto {...p} giro={n % 2 ? 9 : -11}>
    <path d="M-19-3L13-9L20 0L-12 7Z" fill={n % 2 ? "#a4503f" : "#357a4b"} /><path d="M-12 7L20 0V5L-12 12Z" fill="#fdf8e6" />
    <path d="M-19-3L-12 7V12L-19 2Z" fill="#1f2a37" opacity=".55" /><path d="M-6-3L7-5" stroke="#e9b949" strokeWidth="2.5" />
  </Objeto>
);
const Pergamino = ({ n, ...p }) => (
  <Objeto {...p} giro={n % 2 ? -14 : 12}>
    <path d="M-17-9H17V7H-17Z" fill="#e6d7b3" /><path d="M-10-4H10M-10 1H6" stroke="#a98253" strokeWidth="1.5" />
    <g fill="#cdbb98"><rect x="-22" y="-12" width="8" height="22" rx="4" /><rect x="14" y="-12" width="8" height="22" rx="4" /></g>
  </Objeto>
);
const Lapiz = ({ n, ...p }) => (
  <Objeto {...p} giro={n % 2 ? 28 : -32}>
    <path d="M-20-4H11V4H-20Z" fill="#e9b949" /><path d="M-20 0H11V4H-20Z" fill="#c8942f" />
    <path d="M11-4L22 0L11 4Z" fill="#e6d7b3" /><path d="M18-1.5L22 0L18 1.5Z" fill="#1f2a37" /><path d="M-26-4H-20V4H-26Z" fill="#d9877a" />
  </Objeto>
);
const Birrete = (p) => (
  <Objeto {...p} giro={-8}>
    <path d="M-10-5V4Q0 10 10 4V-5Z" fill="#3a4a5c" /><path d="M-22-7L0-16L22-7L0 2Z" fill="#1f2a37" />
    <path d="M0-7L16-4V8" stroke="#e9b949" strokeWidth="2" fill="none" /><circle cx="16" cy="9" r="3" fill="#e9b949" />
  </Objeto>
);
const Cartel = (p) => (
  <Objeto {...p}>
    <path d="M-3 8V-14H3V8Z" fill="#6b4429" /><path d="M-22-32L20-34L23-14L-21-12Z" fill="#a98253" /><path d="M-19-29L18-31L20-17L-18-15Z" fill="#d8b47c" />
    <g fill="#6b4429"><circle cx="-6" cy="-24" r="4" /><circle cx="6" cy="-24.5" r="4" /><path d="M-2-20L2-20L0-17Z" /></g>
  </Objeto>
);
const estrella = "M0-9L2.6-2.8L9-2.5L4 1.8L5.6 8L0 4.5L-5.6 8L-4 1.8L-9-2.5L-2.6-2.8Z";
const Estrellas = ({ x, y, s }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`} fill="#f4d56a" stroke="#c8942f" strokeWidth="1">
    <path d={estrella} /><path d={estrella} transform="translate(16 -12) scale(.6)" /><path d={estrella} transform="translate(-14 7) scale(.45)" />
  </g>
);
const Seta = (p) => (
  <Objeto {...p}>
    <path d="M-8 7L-6-6H1L3 7ZM9 8L10 0H15L16 8Z" fill="#fdf8e6" /><path d="M-15-4Q-13-19-2-19Q10-19 11-4ZM4 1Q6-9 13-8Q20-7 21 2Z" fill="#c9603f" />
    <g fill="#fdf8e6"><circle cx="-6" cy="-11" r="2" /><circle cx="3" cy="-13" r="2.4" /><circle cx="13" cy="-4" r="1.6" /></g>
  </Objeto>
);

export default function IslaMapa({ w, h, camino, losas, deco }) {
  const rnd = azar(7);
  const piezas = { arbol: Arbol, arbusto: Arbusto, roca: Roca, farol: Farol, libros: Libros, tocon: Tocon,
    pluma: Pluma, nido: Nido, libroAbierto: LibroAbierto, libro: Libro, pergamino: Pergamino,
    lapiz: Lapiz, birrete: Birrete, cartel: Cartel, estrellas: Estrellas, seta: Seta };

  const capa = (nombre, contenido) => (
    <svg className={`isla isla--${nombre}`} viewBox={`0 0 ${w} ${h}`} aria-hidden="true">
      {contenido}
    </svg>
  );

  // El orden importa: los tres bloques consumen el mismo generador `rnd`
  const suelo = (
    <>
      <defs>
        <radialGradient id="loma"><stop offset="0" stopColor="#e4eea0" stopOpacity=".75" /><stop offset="1" stopColor="#e4eea0" stopOpacity="0" /></radialGradient>
      </defs>
      {Array.from({ length: 12 }, (_, i) => <ellipse key={i} cx={rnd() * w} cy={rnd() * h} rx={60 + rnd() * 90} ry={25 + rnd() * 35} fill="url(#loma)" />)}
      {Array.from({ length: 35 }, (_, i) => <Mata key={i} x={rnd() * w} y={rnd() * h} flor={i % 11 === 0} />)}
    </>
  );

  // Sendero hundido con losas irregulares
  const sendero = (
    <>
      <g fill="none" strokeLinecap="round">
        <path d={camino} stroke="#38602a" strokeWidth="52" opacity=".55" transform="translate(-2 -3)" />
        <path d={camino} stroke="#a98253" strokeWidth="46" />
        <path d={camino} stroke="#c9a46e" strokeWidth="37" transform="translate(2 2)" />
      </g>
      {losas.map(([x, y], i) => {
        const pts = Array.from({ length: 7 }, (_, k) => {
          const a = (k / 7) * 6.283, r = 9 + rnd() * 6;
          return [x + Math.cos(a) * r * 1.2 + (rnd() - 0.5) * 7, y + Math.sin(a) * r * 0.75];
        });
        const d = contorno(pts);
        return (
          <g key={i}>
            <path d={d} fill="#7e6a4c" transform="translate(1.5 3)" />
            <path d={d} fill={["#e6d7b3", "#d8c59c", "#cdbb98"][i % 3]} />
          </g>
        );
      })}
    </>
  );

  const adornos = [...deco].sort((a, b) => a[2] - b[2]).map(([tipo, x, y, s = 1], i) => {
    const Pieza = piezas[tipo];
    return <Pieza key={i} x={x * w} y={y * h} s={s} n={i + 1} />;
  });

  return (
    <>
      {capa("suelo", suelo)}
      {capa("sendero", sendero)}
      {capa("adornos", adornos)}
    </>
  );
}

/* Bosque de los bordes: solo en la mitad de arriba, lejos del buscador */
const BORDE = [
  [3, 23], [9, 27], [2, 40], [98, 36], [91, 24], [96, 22],
];

export function Bosque() {
  const rnd = azar(23);
  return (
    <>
      <svg className="bosque bosque--suelo" aria-hidden="true">
        {Array.from({ length: 30 }, (_, i) => (
          <svg key={`m${i}`} x={`${rnd() * 100}%`} y={`${rnd() * 100}%`} overflow="visible"><Mata x={0} y={0} flor={i % 9 === 0} /></svg>
        ))}
      </svg>
      <svg className="bosque bosque--adornos" aria-hidden="true">
        {[...BORDE].sort((a, b) => a[1] - b[1]).map(([x, y], i) => {
          const Pieza = i % 4 === 3 ? Arbusto : Arbol;
          return (
            <svg key={i} x={`${x}%`} y={`${y}%`} overflow="visible" className="bosque__borde">
              <Pieza x={0} y={0} s={0.8 + rnd() * 0.45} n={i + 2} />
            </svg>
          );
        })}
      </svg>
    </>
  );
}