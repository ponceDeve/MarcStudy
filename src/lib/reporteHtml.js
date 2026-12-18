// Reporte visual del progreso: un único .html que se abre en cualquier
// navegador. Los datos para importar van dentro, en un bloque oculto.
import { AREAS_UNMSM } from "../data/distribucionExamenUNMSM";
import { formatearMinutos } from "./estadisticas";

const esc = (t) =>
  String(t ?? "").replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]
  );

const fechaCorta = (ms) =>
  new Date(ms).toLocaleString("es-PE", { dateStyle: "medium", timeStyle: "short" });

function svgPuntajes(simulacros) {
  if (simulacros.length < 2) {
    return `<p class="vacio">Haz al menos dos simulacros para ver tu evolución.</p>`;
  }
  const pts = [...simulacros].sort((a, b) => a.fecha - b.fecha);
  const W = 640, H = 260, L = 48, R = 20, T = 24, B = 40;
  const max = Math.max(1, Math.ceil(Math.max(...pts.map((p) => p.puntaje))));
  const x = (i) => L + (pts.length === 1 ? 0 : (i * (W - L - R)) / (pts.length - 1));
  const y = (v) => T + (H - T - B) * (1 - v / max);
  const linea = pts.map((p, i) => `${x(i).toFixed(1)},${y(p.puntaje).toFixed(1)}`).join(" ");
  const ejes = [0, 0.5, 1]
    .map((f) => {
      const v = max * f;
      return `<line class="rejilla" x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}"/>` +
        `<text class="eje" x="${L - 8}" y="${y(v) + 4}" text-anchor="end">${v.toFixed(0)}</text>`;
    })
    .join("");
  const puntos = pts
    .map(
      (p, i) =>
        `<circle class="punto" cx="${x(i)}" cy="${y(p.puntaje)}" r="6"><title>${esc(fechaCorta(p.fecha))}: ${p.puntaje.toFixed(2)}</title></circle>` +
        `<text class="etiqueta" x="${x(i)}" y="${y(p.puntaje) - 14}" text-anchor="middle">${p.puntaje.toFixed(2)}</text>`
    )
    .join("");
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Evolución de puntajes de simulacros">${ejes}<polyline class="trazo" points="${linea}"/>${puntos}</svg>`;
}

function apilada({ correctas, incorrectas, blanco, total }) {
  const t = total || 1;
  const seg = (n, clase) => `<span class="${clase}" style="width:${(n / t) * 100}%"></span>`;
  return `<div class="apilada" title="Correctas, incorrectas y en blanco">${seg(correctas, "ok")}${seg(incorrectas, "mal")}${seg(blanco, "blanco")}</div>`;
}

const CSS = `
:root{--primario:#2a6f9e;--acento:#e9b949;--acento-oscuro:#c99a2e;--exito:#357a4b;--peligro:#a94a44;--fondo:#f1f6f4;--superficie:#ffffff;--tinta:#1f2a33;--tinta-suave:#55626e;--borde:#d7e1dd}
*{box-sizing:border-box}
body{margin:0;font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;background:var(--fondo);color:var(--tinta);line-height:1.45}
main{max-width:920px;margin:0 auto;padding:32px 20px 48px}
h1{margin:0 0 4px;font-size:2rem;color:var(--tinta)}
.fecha{color:var(--tinta-suave);margin:0 0 28px}
.panel{background:var(--superficie);border-radius:20px;padding:24px;margin-bottom:24px;box-shadow:0 2px 10px rgba(31,42,51,.08)}
.panel h2{margin:0 0 18px;font-size:1.1rem;text-align:center;text-transform:uppercase;letter-spacing:.04em;color:var(--primario)}
.kpis{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px}
@media (max-width:560px){.kpis{grid-template-columns:repeat(2,minmax(0,1fr))}}
.kpi{background:var(--fondo);border-radius:14px;padding:14px;display:flex;align-items:center;gap:12px}
.kpi svg{width:28px;height:28px;flex:0 0 auto;fill:none;stroke:var(--primario);stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.kpi strong{display:block;font-size:1.5rem;color:var(--tinta)}
.kpi span{display:block;color:var(--tinta-suave);font-size:.9rem}
.semana{display:grid;grid-template-columns:repeat(7,1fr);gap:8px;height:190px;align-items:end;text-align:center}
.col{display:flex;flex-direction:column;align-items:center;height:100%;justify-content:flex-end}
.val{font-size:.8rem;color:var(--tinta-suave);min-height:1.2em}
.barra{flex:1;width:100%;max-width:38px;display:flex;align-items:flex-end;background:var(--fondo);border-radius:10px;overflow:hidden}
.barra>div{width:100%;border-radius:10px;background:linear-gradient(180deg,var(--acento),var(--acento-oscuro))}
.dia{font-size:.8rem;margin-top:6px;color:var(--tinta-suave)}
.fila{display:grid;grid-template-columns:minmax(110px,max-content) 1fr auto;gap:12px;align-items:center;margin:8px 0}
.pista{height:16px;border-radius:999px;background:var(--fondo);overflow:hidden}
.pista>div{height:100%;border-radius:999px;background:linear-gradient(90deg,var(--primario),#3f9a84)}
.fila strong{min-width:2ch;text-align:right}
svg{width:100%;height:auto;display:block}
svg text{fill:var(--tinta-suave);font-size:13px}
svg .trazo{fill:none;stroke:var(--primario);stroke-width:3;stroke-linejoin:round}
svg .punto{fill:var(--acento-oscuro);stroke:#fff;stroke-width:2}
svg .rejilla{stroke:var(--borde);stroke-dasharray:4 4}
svg .etiqueta{fill:var(--tinta);font-weight:700}
.sim{list-style:none;border:1px solid var(--borde);border-radius:14px;padding:14px;margin-bottom:12px}
.sim ul,ul{list-style:none;padding:0;margin:0}
.cab{display:flex;justify-content:space-between;gap:12px;align-items:flex-start}
.cab span{display:block;color:var(--tinta-suave);font-size:.9rem}
.cab b{font-size:1.4rem;color:var(--primario)}
.apilada{display:flex;height:10px;border-radius:999px;overflow:hidden;background:var(--fondo);margin:10px 0}
.apilada .ok{background:var(--exito)}.apilada .mal{background:var(--peligro)}.apilada .blanco{background:#b9c4c0}
.sim p{margin:0;color:var(--tinta-suave);font-size:.92rem}
.vacio{color:var(--tinta-suave)}
@media print{body{background:#fff}.panel{box-shadow:none}}
`;

const ICONOS = {
  reloj: '<path d="M6 2h12M6 22h12M7 2v4l5 6-5 6v4M17 2v4l-5 6 5 6v4"/>',
  fuego: '<path d="M12 2c2 4 6 6 6 11a6 6 0 0 1-12 0c0-3 2-5 3-7 0 2 1 3 2 3 0-3 0-5 1-7z"/>',
  check: '<circle cx="12" cy="12" r="10"/><polyline points="8 12 11 15 16 9"/>',
  deshacer: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><polyline points="3 3 3 8 8 8"/>',
  calendario: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M3 10h18M8 2v4M16 2v4"/><polyline points="9 16 11 18 15 14"/>',
  trofeo: '<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4zM7 6H4v2a3 3 0 0 0 3 3M17 6h3v2a3 3 0 0 1-3 3"/>',
};
const icono = (nombre) => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONOS[nombre]}</svg>`;

// `e` son las estadísticas, `simulacros` el historial y `json` el respaldo ya escapado.
export function construirReporte({ e, simulacros, fecha, json, nombre }) {
  const titulo = nombre ? `Progreso de ${esc(nombre)}` : "Mi progreso";
  const kpis = [
    ["reloj", "Tiempo de hoy", formatearMinutos(e.hoy)],
    ["fuego", "Días seguidos", e.racha],
    ["check", "Temas completados", e.temas],
    ["deshacer", "Repasos hechos", e.repasosHechos],
    ["calendario", "Repasos pendientes", e.repasosPendientes],
    ["trofeo", "Mejor puntaje", e.mejorPuntaje === null ? "—" : e.mejorPuntaje.toFixed(2)],
  ]
    .map(
      ([ic, n, v]) =>
        `<div class="kpi">${icono(ic)}<div><strong>${esc(v)}</strong><span>${esc(n)}</span></div></div>`
    )
    .join("");

  const maxSemana = Math.max(1, ...e.semana.map((d) => d.minutos));
  const semana = e.semana
    .map(
      (d) =>
        `<div class="col"><span class="val">${d.minutos || ""}</span><div class="barra"><div style="height:${(d.minutos / maxSemana) * 100}%"></div></div><span class="dia">${esc(d.dia)}</span></div>`
    )
    .join("");

  const maxCurso = Math.max(1, ...e.porCurso.map(([, n]) => n));
  const cursos = e.porCurso.length
    ? e.porCurso
        .map(
          ([c, n]) =>
            `<div class="fila"><span>${esc(c)}</span><div class="pista"><div style="width:${(n / maxCurso) * 100}%"></div></div><strong>${n}</strong></div>`
        )
        .join("")
    : `<p class="vacio">Aún no hay temas completados.</p>`;

  const lista = simulacros.length
    ? simulacros
        .map(
          (s) =>
            `<li class="sim"><div class="cab"><div><strong>Área ${esc(s.area)}: ${esc(AREAS_UNMSM[s.area])}</strong><span>${esc(fechaCorta(s.fecha))}</span></div><b>${s.puntaje.toFixed(2)}</b></div>${apilada(s)}<p>${s.correctas} correctas · ${s.incorrectas} incorrectas · ${s.blanco} en blanco de ${s.total}</p></li>`
        )
        .join("")
    : `<p class="vacio">Aún no tienes simulacros guardados.</p>`;

  return `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${titulo} · MarcStudy · ${esc(fecha)}</title>
<style>${CSS}</style>
</head>
<body>
<main>
<h1>${titulo}</h1>
<p class="fecha">Exportado el ${esc(fecha)}</p>

<section class="panel"><h2>Resumen</h2><div class="kpis">${kpis}</div></section>

<section class="panel"><h2>Últimos 7 días: ${esc(formatearMinutos(e.totalSemana))}</h2><div class="semana">${semana}</div>
<p class="vacio">En total: ${esc(formatearMinutos(e.total))}. Solo suma el tiempo de pomodoros terminados, sin los descansos. Entrar a la app o abrir temas no suma minutos.</p></section>

<section class="panel"><h2>Temas completados por curso</h2>${cursos}</section>

<section class="panel"><h2>Evolución de puntajes</h2>${svgPuntajes(simulacros)}</section>

<section class="panel"><h2>Historial de simulacros</h2><ul>${lista}</ul></section>
</main>
<script type="application/json" id="marcstudy-respaldo">${json}</script>
</body>
</html>
`;
}
