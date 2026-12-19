// Versión de la app y búsqueda de actualizaciones.
//
// La versión sale del campo "version" de package.json al compilar. Para sacar una
// versión nueva: sube ese número, publica los instaladores del APK y el EXE en
// GitHub (Releases) y, al final, despliega la web (npm run deploy).
//
// En el APK y el EXE, «Buscar actualización» abre en el navegador la página
// /actualizar de la web, mandándole la versión instalada. La web publicada es
// siempre la más reciente, así que ahí se compara y se ofrece la descarga.

export const VERSION_APP =
  typeof __APP_VERSION__ !== "undefined" ? __APP_VERSION__ : "0.0.0";

export const URL_ACTUALIZAR = "https://poncedeve.github.io/MarcStudy/actualizar";

const FORMATO_VERSION = /^\d+(\.\d+){0,3}$/;

export function esVersionValida(v) {
  return typeof v === "string" && FORMATO_VERSION.test(v);
}

// 1 si a es más nueva que b, -1 si es más vieja, 0 si son iguales (ej. "1.2.0" y "1.10.0").
export function compararVersiones(a, b) {
  const pa = String(a).split(".").map(Number);
  const pb = String(b).split(".").map(Number);
  const largo = Math.max(pa.length, pb.length);
  for (let i = 0; i < largo; i++) {
    const x = pa[i] || 0;
    const y = pb[i] || 0;
    if (x > y) return 1;
    if (x < y) return -1;
  }
  return 0;
}

function esElectron() {
  return /Electron/i.test(navigator.userAgent);
}

async function abrirEnNavegador(url) {
  try {
    if (globalThis.Capacitor?.isNativePlatform?.() && !esElectron()) {
      const { Browser } = await import("@capacitor/browser");
      await Browser.open({ url });
    } else {
      // Electron abre los enlaces https en el navegador del sistema (electron/main.cjs).
      window.open(url, "_blank");
    }
  } catch {
    window.open(url, "_blank");
  }
}

export function buscarActualizacion() {
  return abrirEnNavegador(`${URL_ACTUALIZAR}?v=${encodeURIComponent(VERSION_APP)}`);
}
