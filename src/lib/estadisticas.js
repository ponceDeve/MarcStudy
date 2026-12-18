// Tiempo de estudio y resumen de avance. El tiempo se anota siempre (también
// sin licencia) para que quien la active ya tenga sus datos.
import { fechaHoy, fechaMasN, leerLog, clasificarRepasos } from "./repasoStorage";
import { leerHistorial } from "./historialSimulacros";

const CLAVE_TIEMPO = "marcstudy_tiempo_estudio"; // { "2026-12-12": minutos }

function leerJSON(clave, porDefecto) {
  try {
    return JSON.parse(localStorage.getItem(clave)) ?? porDefecto;
  } catch {
    return porDefecto;
  }
}

export function registrarTiempoEstudio(segundos) {
  const minutos = Math.round(segundos / 60);
  if (minutos <= 0) return;
  const mapa = leerJSON(CLAVE_TIEMPO, {});
  const hoy = fechaHoy();
  mapa[hoy] = (mapa[hoy] || 0) + minutos;
  try {
    localStorage.setItem(CLAVE_TIEMPO, JSON.stringify(mapa));
  } catch {
    /* sin espacio: el pomodoro sigue funcionando */
  }
}

export function formatearMinutos(min) {
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60);
  const m = min % 60;
  return m ? `${h} h ${m} min` : `${h} h`;
}

export function calcularEstadisticas() {
  const tiempo = leerJSON(CLAVE_TIEMPO, {});
  const temas = leerJSON("temasCompletados", []);
  const log = leerLog();
  const simulacros = leerHistorial();
  const hoy = fechaHoy();

  const semana = Array.from({ length: 7 }, (_, i) => {
    const fecha = fechaMasN(hoy, i - 6);
    const [y, m, d] = fecha.split("-").map(Number);
    const dia = new Date(y, m - 1, d).toLocaleDateString("es-PE", { weekday: "short" });
    return { fecha, dia: dia.replace(".", ""), minutos: tiempo[fecha] || 0 };
  });

  // Un día cuenta para la racha si hubo pomodoro, tema, repaso o simulacro.
  const activos = new Set(Object.keys(tiempo));
  log.forEach((e) => {
    activos.add(e.fechaCompletado);
    Object.values(e.fechasRepasos || {}).forEach((f) => activos.add(f));
  });
  simulacros.forEach((s) => {
    const d = new Date(s.fecha);
    activos.add(
      `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`
    );
  });
  let racha = 0;
  // Si hoy aún no estudió, la racha de ayer sigue viva.
  let dia = activos.has(hoy) ? hoy : fechaMasN(hoy, -1);
  while (activos.has(dia)) {
    racha += 1;
    dia = fechaMasN(dia, -1);
  }

  const porCurso = {};
  temas.forEach((id) => {
    const curso = String(id).split("_")[0];
    porCurso[curso] = (porCurso[curso] || 0) + 1;
  });

  return {
    hoy: tiempo[hoy] || 0,
    semana,
    totalSemana: semana.reduce((s, d) => s + d.minutos, 0),
    total: Object.values(tiempo).reduce((s, n) => s + n, 0),
    racha,
    temas: temas.length,
    porCurso: Object.entries(porCurso).sort((a, b) => b[1] - a[1]),
    repasosHechos: log.reduce((s, e) => s + (e.repasosDone?.length || 0), 0),
    repasosPendientes: clasificarRepasos(log).repasosHoy.length,
    simulacros: simulacros.length,
    mejorPuntaje: simulacros.length ? Math.max(...simulacros.map((s) => s.puntaje)) : null,
  };
}
