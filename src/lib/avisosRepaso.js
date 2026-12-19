// Cálculo de los avisos de repaso. Lo usan las dos plataformas para avisar
// lo mismo y a las mismas horas:
//   - APK (Android): utils/notificaciones.js los programa con Capacitor.
//   - EXE (Windows): utils/notificacionesEscritorio.js los envía a Electron.
import { leerRecordatorios } from "./recordatorios";
import { accesoCompleto } from "./limitesWeb";
import { leerLog, proximoRepaso, fechaHoy, fechaMasN } from "./repasoStorage";

export const TOTAL_AVISOS_REPASO = 21; // 7 días x 3 horas

// Devuelve [{ at: "ISO", titulo, cuerpo, ruta }] con las próximas horas de
// aviso. Hoy y mañana sin licencia; 7 días con licencia.
export function calcularAvisosRepaso(ahora = new Date()) {
  const { activo, horas } = leerRecordatorios();
  if (!activo) return [];
  const dias = accesoCompleto() ? 7 : 2;
  const hoy = fechaHoy();
  const log = leerLog();
  const salida = [];

  for (let d = 0; d < dias; d++) {
    const fechaDia = fechaMasN(hoy, d);
    const pendientes = log.filter((entrada) => {
      const prox = proximoRepaso(entrada);
      return prox && prox.fecha <= fechaDia;
    });
    if (pendientes.length === 0) continue;

    const lista = pendientes
      .slice(0, 3)
      .map((e) => (e.tema ? `${e.subject}: ${e.tema}` : e.subject))
      .join("\n");
    const extra = pendientes.length > 3 ? `\ny ${pendientes.length - 3} más…` : "";
    const titulo =
      pendientes.length === 1
        ? "Tienes 1 repaso pendiente"
        : `Tienes ${pendientes.length} repasos pendientes`;

    const [y, m, dd] = fechaDia.split("-").map(Number);
    for (const h of horas) {
      const at = new Date(y, m - 1, dd, h, 0, 0);
      if (at <= ahora || salida.length >= TOTAL_AVISOS_REPASO) continue;
      salida.push({
        at: at.toISOString(),
        titulo,
        cuerpo: lista + extra,
        ruta: "/repaso",
      });
    }
  }
  return salida;
}
