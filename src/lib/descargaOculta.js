// Descarga oculta: mientras no se cobre (EXIGIR_LICENCIA = false), la descarga
// de la app no se muestra en ningún lugar de la web. No hay desbloqueo secreto.
import { EXIGIR_LICENCIA } from "./configTienda";

// ¿Está oculta la descarga? (para código que no es un componente)
export function descargaOculta() {
  return !EXIGIR_LICENCIA;
}

// Igual, para componentes.
export function useDescargaOculta() {
  return !EXIGIR_LICENCIA;
}
