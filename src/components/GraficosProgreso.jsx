import { AREAS_UNMSM } from "../data/distribucionExamenUNMSM";

const fechaCorta = (ms) =>
  new Date(ms).toLocaleString("es-PE", { dateStyle: "medium", timeStyle: "short" });

// Evolución de puntajes en el tiempo (línea con puntos).
export function GraficoPuntajes({ simulacros }) {
  if (simulacros.length < 2) {
    return (
      <p className="grafico__vacio">
        Haz al menos dos simulacros para ver tu evolución.
      </p>
    );
  }
  const pts = [...simulacros].sort((a, b) => a.fecha - b.fecha);
  const W = 640, H = 260, L = 48, R = 20, T = 24, B = 40;
  const max = Math.max(1, Math.ceil(Math.max(...pts.map((p) => p.puntaje))));
  const x = (i) => L + (pts.length === 1 ? 0 : (i * (W - L - R)) / (pts.length - 1));
  const y = (v) => T + (H - T - B) * (1 - v / max);
  const linea = pts.map((p, i) => `${x(i).toFixed(1)},${y(p.puntaje).toFixed(1)}`).join(" ");

  return (
    <svg
      className="grafico__svg"
      viewBox={`0 0 ${W} ${H}`}
      role="img"
      aria-label="Evolución de puntajes de simulacros"
    >
      {[0, 0.5, 1].map((f) => {
        const v = max * f;
        return (
          <g key={f}>
            <line className="grafico__rejilla" x1={L} x2={W - R} y1={y(v)} y2={y(v)} />
            <text x={L - 8} y={y(v) + 4} textAnchor="end">
              {v.toFixed(0)}
            </text>
          </g>
        );
      })}
      <polyline className="grafico__trazo" points={linea} />
      {pts.map((p, i) => (
        <g key={p.id ?? i}>
          <circle className="grafico__punto" cx={x(i)} cy={y(p.puntaje)} r="6">
            <title>
              {fechaCorta(p.fecha)}: {p.puntaje.toFixed(2)} (Área {p.area}: {AREAS_UNMSM[p.area]})
            </title>
          </circle>
          <text
            className="grafico__etiqueta"
            x={x(i)}
            y={y(p.puntaje) - 14}
            textAnchor="middle"
          >
            {p.puntaje.toFixed(2)}
          </text>
        </g>
      ))}
    </svg>
  );
}

// Temas completados por curso, con barras proporcionales.
export function GraficoCursos({ porCurso }) {
  if (porCurso.length === 0) {
    return <p className="grafico__vacio">Aún no hay temas completados.</p>;
  }
  const max = Math.max(1, ...porCurso.map(([, n]) => n));
  return (
    <div className="grafico__cursos">
      {porCurso.map(([curso, n]) => (
        <div className="grafico__fila" key={curso}>
          <span>{curso}</span>
          <div className="grafico__pista" aria-hidden="true">
            <div style={{ width: `${(n / max) * 100}%` }} />
          </div>
          <strong>{n}</strong>
        </div>
      ))}
    </div>
  );
}

// Correctas, incorrectas y en blanco de un intento, en una sola barra.
export function BarraApilada({ correctas, incorrectas, blanco, total }) {
  const t = total || 1;
  const seg = (n) => `${(n / t) * 100}%`;
  return (
    <div className="grafico__apilada" role="img" aria-label={`${correctas} correctas, ${incorrectas} incorrectas, ${blanco} en blanco`}>
      <span className="ok" style={{ width: seg(correctas) }} />
      <span className="mal" style={{ width: seg(incorrectas) }} />
      <span className="blanco" style={{ width: seg(blanco) }} />
    </div>
  );
}
