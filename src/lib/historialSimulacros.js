// Historial de simulacros (solo APK y EXE). Se guarda en el dispositivo y
// solo un resumen de cada intento, no las preguntas.
import { APP_PAGO } from "./plataforma";

const CLAVE = "historial_simulacros";
const MAXIMO = 100;

export function leerHistorial() {
  try {
    const lista = JSON.parse(localStorage.getItem(CLAVE) || "[]");
    return Array.isArray(lista) ? lista : [];
  } catch {
    return [];
  }
}

function contar(items) {
  const de = (estado) => items.filter((i) => i.estado === estado).length;
  return {
    total: items.length,
    correctas: de("correcta"),
    incorrectas: de("incorrecta"),
    blanco: de("blanco"),
  };
}

// "id" identifica el intento: si se guarda dos veces, queda una sola.
export function guardarSimulacro(id, area, resultados) {
  if (!APP_PAGO) return;
  if (!resultados.detalle.length) return;
  const intento = {
    id,
    fecha: Date.now(),
    area,
    puntaje: resultados.puntajeTotal,
    ...contar(resultados.detalle),
    cursos: resultados.grupos.map((g) => ({
      nombre: g.nombre,
      ...contar(g.items),
    })),
  };
  const lista = [intento, ...leerHistorial().filter((i) => i.id !== id)];
  try {
    localStorage.setItem(CLAVE, JSON.stringify(lista.slice(0, MAXIMO)));
  } catch {
    // Sin espacio: el examen sigue funcionando, solo no queda guardado.
  }
}
