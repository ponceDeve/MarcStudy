// Datos de la tienda y de la licencia.

// TODO ABIERTO (por ahora): con false, la web, el APK y el EXE traen todas las
// funciones sin cuenta ni licencia, y no se muestra nada de inicio de sesión,
// compra ni descarga. Para empezar a cobrar: ponlo en true y, en vite.config.js,
// deja `esPago` solo para los modos "android" y "exe".
export const EXIGIR_LICENCIA = false;

// Descarga del APK (celulares Android) y del EXE (computadoras con Windows).
export const URL_APK = "https://github.com/poncedeve/MarcStudy/releases/latest/download/MarcStudy.apk";
export const URL_EXE = "https://github.com/poncedeve/MarcStudy/releases/latest/download/MarcStudy.exe";

// Enlace de pago de la licencia. Vacío = no se muestran botones de compra.
// Se deja vacío hasta integrar la pasarela de pagos (Culqi o Mercado Pago).
export const URL_COMPRA = "";

// Dirección de tu servidor de licencias, sin la barra final. Por ejemplo:
// "https://marcstudy-licencias.tu-usuario.workers.dev"
export const URL_SERVIDOR = "https://marcstudy-auth.marcstudy.workers.dev";

// ID de cliente OAuth de Google tipo "Aplicación web" (termina en
// .apps.googleusercontent.com). Es público; el secreto vive solo en el servidor.
// Se usa en la web para el botón «Continuar con Google». Vacío = sin login web.
export const GOOGLE_CLIENT_ID = "1017134988599-9cjendcds6uk689qhu7e6ir05hoq37vg.apps.googleusercontent.com";

// Durante la migración desde Whop, las instalaciones que ya tenían una clave
// activada siguen funcionando hasta que su dueño inicie sesión con Google (momento
// en que la clave se vincula a su cuenta). Cuando termine la migración, ponlo en false.
export const PERMITIR_LICENCIA_ANTIGUA = true;

// Página de venta y descarga (antes de bajar la app).
export const BASE_URL_LICENCIA = `${import.meta.env.BASE_URL}licencia`;
