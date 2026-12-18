// Ajustes de los avisos de repaso. Solo cambian algo con licencia; sin ella
// se usan los valores de siempre.
import { accesoCompleto } from "./limitesWeb";

const CLAVE = "marcstudy_recordatorios";
export const HORAS_POR_DEFECTO = [8, 14, 19];
export const HORAS_DISPONIBLES = [6, 8, 10, 12, 14, 16, 19, 21];
export const MAX_HORAS = 3;

export function leerRecordatorios() {
  const base = { activo: true, horas: HORAS_POR_DEFECTO };
  if (!accesoCompleto()) return base;
  try {
    return { ...base, ...JSON.parse(localStorage.getItem(CLAVE) || "{}") };
  } catch {
    return base;
  }
}

export function guardarRecordatorios(ajustes) {
  try {
    localStorage.setItem(CLAVE, JSON.stringify(ajustes));
  } catch {
    /* sin almacenamiento */
  }
}
