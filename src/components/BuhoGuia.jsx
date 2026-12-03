// Búho guía de los tutoriales (SVG). Cuatro poses: saluda, habla, senala, celebra.
// Los colores son fijos para que el personaje se vea igual en modo claro y oscuro.
const AZUL = "#2C6E9E";
const ALA = "#235B86";
const OSCURO = "#1C2733";
const AMARILLO = "#E8B442";
const PANZA = "#E6F0EC";
const PLUMAS = "#BCD3C9";

// hablando: true/false cuando hay audio; si no se pasa, solo "habla" y "celebra" mueven la boca.
export default function BuhoGuia({ pose = "saluda", hablando, className = "" }) {
  const alegre = pose === "celebra";
  const boca = hablando ?? (pose === "habla" || alegre);
  return (
    <svg
      className={`buho buho--${pose} ${className}`.trim()}
      viewBox="-75 -165 180 175"
      role="img"
      aria-label="Búho guía"
    >
      <polygon points="-44,-112 -40,-134 -24,-120" fill={AZUL} />
      <polygon points="44,-112 40,-134 24,-120" fill={AZUL} />
      <ellipse cx="0" cy="-66" rx="50" ry="60" fill={AZUL} />
      <ellipse cx="0" cy="-40" rx="29" ry="32" fill={PANZA} />
      <g fill="none" stroke={PLUMAS} strokeWidth="2" strokeLinecap="round">
        <path d="M-14 -56 q6 5 12 0" />
        <path d="M2 -56 q6 5 12 0" />
        <path d="M-14 -42 q6 5 12 0" />
        <path d="M2 -42 q6 5 12 0" />
        <path d="M-6 -28 q6 5 12 0" />
      </g>
      <circle cx="-20" cy="-96" r="18" fill="#FFFFFF" />
      <circle cx="20" cy="-96" r="18" fill="#FFFFFF" />
      <polygon points="-8,-80 8,-80 0,-68" fill={AMARILLO} />
      {boca && (
        <polygon className="buho__boca" points="-6,-68 6,-68 0,-60" fill="#8E2F2A" />
      )}
      <ellipse cx="-18" cy="-3" rx="14" ry="5" fill={AMARILLO} />
      <ellipse cx="18" cy="-3" rx="14" ry="5" fill={AMARILLO} />

      {pose === "saluda" && (
        <>
          <ellipse cx="-50" cy="-48" rx="10" ry="30" fill={ALA} transform="rotate(10 -50 -48)" />
          <g className="buho__ala buho__ala--der buho__ala--saludo">
            <ellipse cx="58" cy="-106" rx="11" ry="30" fill={ALA} transform="rotate(30 58 -106)" />
          </g>
        </>
      )}
      {pose === "habla" && (
        <>
          <g className="buho__ala buho__ala--izq buho__ala--habla">
            <ellipse cx="-56" cy="-50" rx="11" ry="32" fill={ALA} transform="rotate(25 -56 -50)" />
          </g>
          <g className="buho__ala buho__ala--der buho__ala--habla">
            <ellipse cx="56" cy="-50" rx="11" ry="32" fill={ALA} transform="rotate(-25 56 -50)" />
          </g>
        </>
      )}
      {pose === "senala" && (
        <>
          <ellipse cx="-50" cy="-48" rx="10" ry="30" fill={ALA} transform="rotate(10 -50 -48)" />
          <g className="buho__ala buho__ala--der buho__ala--senala">
            <path d="M42 -84 Q70 -92 96 -82 Q70 -66 42 -62 Z" fill={ALA} />
          </g>
        </>
      )}
      {alegre && (
        <>
          <g className="buho__ala buho__ala--izq buho__ala--festejo">
            <ellipse cx="-58" cy="-104" rx="11" ry="30" fill={ALA} transform="rotate(-30 -58 -104)" />
          </g>
          <g className="buho__ala buho__ala--der buho__ala--festejo">
            <ellipse cx="58" cy="-104" rx="11" ry="30" fill={ALA} transform="rotate(30 58 -104)" />
          </g>
          <circle cx="-72" cy="-146" r="3.5" fill={AMARILLO} />
          <circle cx="70" cy="-156" r="3" fill="#1F6B58" />
          <circle cx="2" cy="-160" r="2.5" fill={AMARILLO} />
          <rect x="-84" y="-92" width="7" height="7" fill="#7FB5DE" transform="rotate(25 -80 -88)" />
          <rect x="76" y="-84" width="7" height="7" fill={AMARILLO} transform="rotate(-20 80 -80)" />
        </>
      )}

      <path d="M-30 -120 V-108 Q0 -98 30 -108 V-120 Z" fill={OSCURO} />
      <polygon points="-54,-126 0,-142 54,-126 0,-110" fill={OSCURO} />
      <path d="M0 -126 L40 -123 V-104" fill="none" stroke={AMARILLO} strokeWidth="2.5" />
      <circle cx="0" cy="-126" r="3.5" fill={AMARILLO} />
      <rect x="37" y="-104" width="6" height="9" fill={AMARILLO} />

      {alegre ? (
        <g fill="none" stroke={OSCURO} strokeWidth="4" strokeLinecap="round">
          <path d="M-30 -94 Q-20 -106 -10 -94" />
          <path d="M10 -94 Q20 -106 30 -94" />
        </g>
      ) : (
        <g className="buho__pupilas">
          <circle cx="-20" cy="-95" r="9.5" fill={OSCURO} />
          <circle cx="-17" cy="-99" r="3" fill="#FFFFFF" />
          <circle cx="20" cy="-95" r="9.5" fill={OSCURO} />
          <circle cx="23" cy="-99" r="3" fill="#FFFFFF" />
        </g>
      )}
    </svg>
  );
}
