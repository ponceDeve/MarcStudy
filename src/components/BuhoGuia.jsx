// Búho guía de los tutoriales (SVG). Cuatro poses: saluda, habla, senala, celebra.
// Diseño: búho azul con orejas de plumas, disco facial blanco, pecho claro y birrete dorado.
// Los colores son fijos para que el personaje se vea igual en modo claro y oscuro.
// Las clases buho__ala, buho__pupilas y buho__boca las anima _tutorial.scss (no cambiarlas).
import { useId } from "react";

const AZUL_DETALLE = "#1F5478";
const OSCURO = "#1C2733";
const AMARILLO = "#E8B442";

// Silueta de cabeza y cuerpo en una sola forma redondeada.
const CUERPO =
  "M0,-136 C14,-136 22,-140 30,-142 C40,-146 48,-140 50,-128 C58,-118 60,-100 58,-84 C56,-56 54,-30 40,-12 C28,2 -28,2 -40,-12 C-54,-30 -56,-56 -58,-84 C-60,-100 -58,-118 -50,-128 C-48,-140 -40,-146 -30,-142 C-22,-140 -14,-136 0,-136 Z";
// Orejas de plumas, detrás de la cabeza (asoman a los lados del birrete).
const OREJA_IZQ =
  "M-32,-132 C-40,-142 -46,-150 -52,-156 C-57,-146 -58,-132 -55,-120 Z";
const OREJA_DER =
  "M32,-132 C40,-142 46,-150 52,-156 C57,-146 58,-132 55,-120 Z";
// Pecho claro y disco facial en forma de corazón.
const PECHO =
  "M0,-98 C-26,-98 -37,-72 -33,-48 C-29,-26 -16,-12 0,-12 C16,-12 29,-26 33,-48 C37,-72 26,-98 0,-98 Z";
const DISCO =
  "M0,-80 C-9,-70 -43,-75 -43,-99 C-43,-123 -14,-125 0,-111 C14,-125 43,-123 43,-99 C43,-75 9,-70 0,-80 Z";
const PICO = "M-8,-88 C-4,-92 4,-92 8,-88 C6,-80 2,-72 0,-70 C-2,-72 -6,-80 -8,-88 Z";
const BOCA = "M-5,-70 Q0,-62 5,-70 Z";

// Alas. Cada una se dibuja una vez (lado izquierdo) y la derecha es su espejo.
const ALA_COLGANDO =
  "M-42,-104 C-64,-98 -80,-68 -78,-40 Q-78,-24 -72,-18 Q-69,-22 -67,-27 Q-67,-14 -61,-9 Q-58,-14 -57,-20 Q-55,-8 -49,-6 Q-46,-12 -46,-20 C-48,-50 -44,-80 -42,-104 Z";
const PLUMAS_COLGANDO = [
  "M-50,-92 C-60,-76 -64,-52 -66,-30",
  "M-48,-88 C-52,-70 -54,-46 -57,-24",
  "M-46,-84 C-47,-66 -47,-44 -51,-18",
];
// Ala levantada (saluda / celebra), versión derecha.
const ALA_ARRIBA =
  "M38,-98 C34,-92 34,-86 38,-80 C46,-82 54,-84 64,-86 C80,-94 100,-116 106,-146 Q101,-148 97,-142 Q99,-151 95,-156 Q90,-155 87,-148 Q86,-155 82,-160 Q78,-150 76,-142 C70,-124 58,-108 38,-98 Z";
const PLUMAS_ARRIBA = [
  "M48,-96 C62,-106 74,-124 82,-144",
  "M52,-92 C68,-100 82,-116 93,-140",
  "M54,-88 C70,-94 86,-108 99,-134",
];

function Plumas({ lineas }) {
  return (
    <g
      fill="none"
      stroke="#143E5E"
      strokeWidth="1.6"
      strokeLinecap="round"
      opacity="0.45"
    >
      {lineas.map((d) => (
        <path key={d} d={d} />
      ))}
    </g>
  );
}

// Filas de plumitas en forma de "v" sobre el pecho.
function filasPecho() {
  let d = "";
  for (let fila = 0; fila < 6; fila += 1) {
    const y = -82 + fila * 10.5;
    const medio = 27 * Math.sin((Math.PI * (y + 98)) / 86);
    const n = Math.max(1, Math.floor((medio * 2) / 8.5));
    const inicio = (-n * 8.5) / 2;
    d += `M${(inicio + (fila % 2 ? 4 : 0)).toFixed(1)},${y} `;
    for (let i = 0; i < n; i += 1) d += "q4.25,4 8.5,0 ";
  }
  return d;
}
const PECHO_PLUMAS = filasPecho();

// hablando: true/false cuando hay audio; si no se pasa, solo "habla" y "celebra" mueven la boca.
export default function BuhoGuia({ pose = "saluda", hablando, className = "" }) {
  const uid = useId().replace(/:/g, "");
  const u = (nombre) => `${uid}-${nombre}`;
  const alegre = pose === "celebra";
  const boca = hablando ?? (pose === "habla" || alegre);

  return (
    <svg
      className={`buho buho--${pose} ${className}`.trim()}
      viewBox="-85 -165 195 175"
      role="img"
      aria-label="Búho guía"
    >
      <defs>
        <linearGradient id={u("cuerpo")} x1="0" y1="-140" x2="0" y2="0" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#3F8DC0" />
          <stop offset="0.55" stopColor="#2C6E9E" />
          <stop offset="1" stopColor="#21557D" />
        </linearGradient>
        <radialGradient id={u("luz")} cx="-20" cy="-118" r="55" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#A9DBF5" stopOpacity="0.4" />
          <stop offset="1" stopColor="#A9DBF5" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={u("sombra")} cx="0" cy="-75" r="68" gradientUnits="userSpaceOnUse">
          <stop offset="0.6" stopColor="#0F2B44" stopOpacity="0" />
          <stop offset="1" stopColor="#0F2B44" stopOpacity="0.35" />
        </radialGradient>
        <linearGradient id={u("pecho")} x1="0" y1="-98" x2="0" y2="-12" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#F4F9F6" />
          <stop offset="1" stopColor="#D5E5DE" />
        </linearGradient>
        <radialGradient id={u("disco")} cx="0" cy="-100" r="46" gradientUnits="userSpaceOnUse">
          <stop offset="0.55" stopColor="#FFFFFF" />
          <stop offset="1" stopColor="#DCEAEF" />
        </radialGradient>
        <linearGradient id={u("ojo")} x1="0" y1="-115" x2="0" y2="-81" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#CFDFE8" />
          <stop offset="0.45" stopColor="#FFFFFF" />
        </linearGradient>
        <radialGradient id={u("iris")} cx="0" cy="-96" r="11" gradientUnits="userSpaceOnUse">
          <stop offset="0.45" stopColor="#F2C45A" />
          <stop offset="1" stopColor="#C98A22" />
        </radialGradient>
        <linearGradient id={u("pico")} x1="0" y1="-92" x2="0" y2="-70" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#F6CB62" />
          <stop offset="1" stopColor="#D79A2A" />
        </linearGradient>
        <linearGradient id={u("birrete")} x1="0" y1="-150" x2="0" y2="-116" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#2F3E4E" />
          <stop offset="1" stopColor="#141C25" />
        </linearGradient>
        <linearGradient id={u("oreja")} x1="0" y1="-160" x2="0" y2="-118" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#1F5B86" />
          <stop offset="1" stopColor="#2C6E9E" />
        </linearGradient>
        {/* Un degradado por tipo de ala */}
        {["colgando", "arriba"].map((n) => (
          <linearGradient key={n} id={`${u(n)}-g`} x1="0" y1="-110" x2="0" y2="-10" gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#2E7BAE" />
            <stop offset="1" stopColor="#1A4C73" />
          </linearGradient>
        ))}
      </defs>

      {/* Sombra en el suelo */}
      <ellipse cx="0" cy="1" rx="38" ry="4.5" fill="#0F2B44" opacity="0.14" />

      {/* Orejas, detrás de la cabeza */}
      <path d={OREJA_IZQ} fill={`url(#${u("oreja")})`} />
      <path d={OREJA_DER} fill={`url(#${u("oreja")})`} />

      {/* Cuerpo, con luz arriba a la izquierda y sombra en los bordes */}
      <path d={CUERPO} fill={`url(#${u("cuerpo")})`} />
      <path d={CUERPO} fill={`url(#${u("luz")})`} />
      <path d={CUERPO} fill={`url(#${u("sombra")})`} />

      {/* Pecho */}
      <path d={PECHO} fill={`url(#${u("pecho")})`} />
      <path d={PECHO_PLUMAS} fill="none" stroke="#86A9BD" strokeWidth="1.5" strokeLinecap="round" opacity="0.6" />

      {/* Patas con tres dedos */}
      {[-18, 18].map((x) => (
        <g key={x}>
          <ellipse cx={x} cy="-3" rx="11" ry="4.6" fill="#E8B442" />
          <path
            d={`M${x - 4},-6 V0 M${x + 4},-6 V0`}
            stroke="#B9801F"
            strokeWidth="1.2"
            strokeLinecap="round"
            opacity="0.7"
          />
        </g>
      ))}

      {/* Cara */}
      <path d={DISCO} fill={`url(#${u("disco")})`} stroke="#C5D8E0" strokeWidth="1" strokeLinejoin="round" />
      {alegre ? (
        <g fill="none" stroke={OSCURO} strokeWidth="4" strokeLinecap="round">
          <path d="M-30,-98 Q-18,-108 -6,-98" />
          <path d="M6,-98 Q18,-108 30,-98" />
        </g>
      ) : (
        <g>
          {[-18, 18].map((x) => (
            <circle key={x} cx={x} cy="-98" r="17" fill={`url(#${u("ojo")})`} stroke={AZUL_DETALLE} strokeWidth="2.2" />
          ))}
          <g className="buho__pupilas">
            {[-18, 18].map((x) => (
              <g key={x}>
                <circle cx={x} cy="-96" r="11" fill={`url(#${u("iris")})`} />
                <circle cx={x} cy="-96" r="6.8" fill={OSCURO} />
                <circle cx={x + 3.2} cy="-99.5" r="3" fill="#FFFFFF" />
                <circle cx={x - 3} cy="-92.5" r="1.4" fill="#FFFFFF" opacity="0.8" />
              </g>
            ))}
          </g>
        </g>
      )}
      <path d={PICO} fill={`url(#${u("pico")})`} stroke="#B9801F" strokeWidth="0.8" strokeLinejoin="round" />
      <path d="M-3,-89 Q0,-91 3,-89" fill="none" stroke="#FFF1C2" strokeWidth="1.4" strokeLinecap="round" opacity="0.8" />
      {boca && <path className="buho__boca" d={BOCA} fill="#8E2F2A" />}

      {/* Alas según la pose */}
      {pose === "saluda" && (
        <>
          <g>
            <path d={ALA_COLGANDO} fill={`url(#${u("colgando")}-g)`} stroke="#173F5E" strokeWidth="1.2" strokeLinejoin="round" />
            <Plumas lineas={PLUMAS_COLGANDO} />
          </g>
          <g className="buho__ala buho__ala--der buho__ala--saludo">
            <path d={ALA_ARRIBA} fill={`url(#${u("arriba")}-g)`} stroke="#173F5E" strokeWidth="1.2" strokeLinejoin="round" />
            <Plumas lineas={PLUMAS_ARRIBA} />
          </g>
        </>
      )}
      {pose === "habla" && (
        <>
          <g className="buho__ala buho__ala--izq buho__ala--habla">
            <path d={ALA_COLGANDO} fill={`url(#${u("colgando")}-g)`} stroke="#173F5E" strokeWidth="1.2" strokeLinejoin="round" />
            <Plumas lineas={PLUMAS_COLGANDO} />
          </g>
          <g className="buho__ala buho__ala--der buho__ala--habla">
            <g transform="scale(-1 1)">
              <path d={ALA_COLGANDO} fill={`url(#${u("colgando")}-g)`} stroke="#173F5E" strokeWidth="1.2" strokeLinejoin="round" />
              <Plumas lineas={PLUMAS_COLGANDO} />
            </g>
          </g>
        </>
      )}
      {pose === "senala" && (
        <>
          <g>
            <path d={ALA_COLGANDO} fill={`url(#${u("colgando")}-g)`} stroke="#173F5E" strokeWidth="1.2" strokeLinejoin="round" />
            <Plumas lineas={PLUMAS_COLGANDO} />
          </g>
          {/* Ala derecha colgando, igual que en "Habla" */}
          <g transform="scale(-1 1)">
            <path d={ALA_COLGANDO} fill={`url(#${u("colgando")}-g)`} stroke="#173F5E" strokeWidth="1.2" strokeLinejoin="round" />
            <Plumas lineas={PLUMAS_COLGANDO} />
          </g>
        </>
      )}
      {alegre && (
        <>
          <g className="buho__ala buho__ala--izq buho__ala--festejo">
            <g transform="scale(-1 1)">
              <path d={ALA_ARRIBA} fill={`url(#${u("arriba")}-g)`} stroke="#173F5E" strokeWidth="1.2" strokeLinejoin="round" />
              <Plumas lineas={PLUMAS_ARRIBA} />
            </g>
          </g>
          <g className="buho__ala buho__ala--der buho__ala--festejo">
            <path d={ALA_ARRIBA} fill={`url(#${u("arriba")}-g)`} stroke="#173F5E" strokeWidth="1.2" strokeLinejoin="round" />
            <Plumas lineas={PLUMAS_ARRIBA} />
          </g>
          <circle cx="-72" cy="-146" r="3.5" fill={AMARILLO} />
          <circle cx="70" cy="-156" r="3" fill="#1F6B58" />
          <circle cx="2" cy="-160" r="2.5" fill={AMARILLO} />
          <rect x="-84" y="-92" width="7" height="7" fill="#7FB5DE" transform="rotate(25 -80 -88)" />
          <rect x="76" y="-84" width="7" height="7" fill={AMARILLO} transform="rotate(-20 80 -80)" />
        </>
      )}

      {/* Birrete de graduación */}
      <path d="M-30,-132 V-120 Q0,-112 30,-120 V-132 Z" fill="#161E28" />
      <path d="M-56,-136 Q0,-156 56,-136 Q0,-116 -56,-136 Z" fill={`url(#${u("birrete")})`} />
      <path d="M-50,-137 Q0,-153 50,-137" fill="none" stroke="#FFFFFF" strokeWidth="1.2" strokeLinecap="round" opacity="0.18" />
      <path d="M0,-146 Q20,-146 38,-140 V-124" fill="none" stroke={AMARILLO} strokeWidth="2.5" strokeLinecap="round" />
      <circle cx="0" cy="-146" r="3.5" fill={AMARILLO} />
      <rect x="35" y="-124" width="6" height="9" rx="2" fill={AMARILLO} />
      <path d="M36,-115 V-107 M38,-115 V-106 M40,-115 V-107" stroke={AMARILLO} strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}