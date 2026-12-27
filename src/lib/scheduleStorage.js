// Semana armada a mano desde "Cambiar cursos". Solo se guardan los días
// modificados; los demás siguen con el plan recomendado.
const CLAVE = "horario_semana_v1";

export const MAX_CURSOS_POR_DIA = 6;
export const LIMITE_NOMBRE_CURSO = 40;

export function leerSemana() {
  try {
    return JSON.parse(localStorage.getItem(CLAVE)) || {};
  } catch {
    return {};
  }
}

export function guardarSemana(semana) {
  try {
    localStorage.setItem(CLAVE, JSON.stringify(semana));
  } catch (e) {
    console.error("Error guardando la semana:", e);
  }
}

export function pomodorosBase(dia, curso) {
  return leerSemana()[dia]?.find((c) => c.subject === curso)?.pomodoros || 1;
}
