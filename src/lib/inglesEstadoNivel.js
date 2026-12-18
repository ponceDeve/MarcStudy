export const ETIQUETA = {
  bloqueado: "Bloqueado",
  disponible: "Disponible",
  progreso: "En progreso",
  completado: "Completado",
};
export const SIMBOLO = { bloqueado: "⊘", disponible: "○", progreso: "◐", completado: "✓" };
// Los niveles están siempre abiertos: no hay candados en ninguna versión.
export function calcularEstado(lista, i) {
  const n = lista[i];
  if (n.hechas >= n.total) return "completado";
  if (n.hechas > 0) return "progreso";
  return "disponible";
}
export const calcularPorcentaje = (n) => Math.round((n.hechas / n.total) * 100);
export function columnasSegunAncho(ancho) {
  if (ancho <= 480) return 3;
  if (ancho <= 768) return 4;
  if (ancho <= 1024) return 5;
  return 6;
}
