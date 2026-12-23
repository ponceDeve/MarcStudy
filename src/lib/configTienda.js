// Datos de la tienda y de la licencia.

// COBRO ACTIVO: con true, las funciones de la app (APK y EXE) requieren una
// licencia activada con la cuenta de Google. La web sigue con su versión limitada.
// Con false, el APK y el EXE traen todas las funciones gratis, sin cuenta ni licencia.
// El botón de ver beneficios se muestra siempre.
export const EXIGIR_LICENCIA = false;

// LOGIN DE PRUEBA: muestra el inicio de sesión con Google y arranca el servicio
// de cuentas, pero NO bloquea funciones. Sirve para probar la compra mientras
// todo sigue abierto. Con EXIGIR_LICENCIA = true, el login se muestra igual.
export const LOGIN_ACTIVO = false;

// ¿Se muestran las cuentas (login, compra, licencia)?
export const MOSTRAR_LOGIN = EXIGIR_LICENCIA || LOGIN_ACTIVO;

// Descarga del APK (celulares Android) y del EXE (computadoras con Windows).
// PEGA AQUÍ el enlace de tu app en Microsoft Store (https://apps.microsoft.com/detail/...).
export const URL_STORE = "";

// En la web ya no se entregan archivos: Windows va a la Store y Android está en "Próximamente".
export const URL_APK = "";
export const URL_EXE = URL_STORE;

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