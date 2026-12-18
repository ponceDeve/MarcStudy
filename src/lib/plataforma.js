// Bandera de compilación. Vale true solo en el APK (--mode android) y el EXE
// (--mode exe). En la web vale false: el código marcado con APP_PAGO queda
// fuera del archivo que se descarga.
export const APP_PAGO =
  typeof __APP_PAGO__ !== "undefined" ? __APP_PAGO__ : false;
