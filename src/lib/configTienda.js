// Datos de la tienda y de la licencia.

// MODO DE PRUEBA: con false, el APK y el EXE traen todas las funciones sin
// pedir clave. Cuando esté lista la venta, cámbialo a true para que cada
// función de pago exija una licencia activada.
export const EXIGIR_LICENCIA = false;

// Descarga del APK (celulares Android) y del EXE (computadoras con Windows).
export const URL_APK = "https://github.com/poncedeve/MarcStudy/releases/latest/download/MarcStudy.apk";
export const URL_EXE = "https://github.com/poncedeve/MarcStudy/releases/latest/download/MarcStudy.exe";

// Enlace de pago de la licencia. Vacío = no se muestran botones de compra.
export const URL_COMPRA = "https://whop.com/marcstudy/marcstudy-02";

// Dirección de tu servidor de licencias, sin la barra final. Por ejemplo:
// "https://marcstudy-licencias.tu-usuario.workers.dev"
export const URL_SERVIDOR = "";

// Página de venta y descarga (antes de bajar la app).
export const BASE_URL_LICENCIA = `${import.meta.env.BASE_URL}licencia`;
