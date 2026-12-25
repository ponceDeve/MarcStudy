import {
  esAppInstalada,
  opcionDescarga,
  abrirActivacion,
} from "../lib/limitesWeb";
import { Link } from "react-router-dom";
import { URL_COMPRA, EXIGIR_LICENCIA } from "../lib/configTienda";
import { descargaOculta, useDescargaOculta } from "../lib/descargaOculta";

// ¿Hay algo que ofrecerle a esta persona? (activar, comprar o descargar)
export function hayCaminoApp() {
  return esAppInstalada() || (!!opcionDescarga() && !descargaOculta());
}

// Frase que se agrega al final de los avisos.
export function fraseInvitacion() {
  if (window.marcstudy?.esPruebaStore) return " Compra la versión completa para usarlo sin límite.";
  if (!esAppInstalada() && /Android/i.test(navigator.userAgent)) return " Próximamente en Play Store.";
  if (!EXIGIR_LICENCIA) return esAppInstalada() ? "" : " Instala la app para usarlo sin límite.";
  return esAppInstalada()
    ? " Activa tu licencia para usarlo sin límite."
    : " Instala la app y activa tu licencia para usarlo sin límite.";
}

// Botones de los avisos:
//  - En la app: "Activar licencia" y "Comprar licencia".
//  - En la web: "Comprar licencia" y la descarga de su dispositivo.
// Usa los mismos estilos que el modal del duelo.
export default function AccionesApp({ onVolver }) {
  const enApp = esAppInstalada();
  const prueba = !!window.marcstudy?.esPruebaStore;
  const descarga = opcionDescarga();
  const oculta = useDescargaOculta();
  const puedeComprar = !!URL_COMPRA && (enApp || !!descarga);

  return (
    <div className="duelo-opciones">
      {prueba && (
        <button
          type="button"
          className="duelo-btn duelo-btn--primary"
          onClick={() => window.marcstudy.abrirStore()}
        >
          Comprar en Microsoft Store
        </button>
      )}

      {enApp && !prueba && (
        <button
          type="button"
          className="duelo-btn duelo-btn--primary"
          onClick={() => {
            onVolver?.();
            abrirActivacion();
          }}
        >
          Activar licencia
        </button>
      )}

      {puedeComprar && (
        <Link
          className={`duelo-btn${enApp ? "" : " duelo-btn--primary"}`}
          to="/licencia"
          onClick={() => onVolver?.()}
        >
          Comprar licencia
        </Link>
      )}

      {!enApp && descarga && !oculta && (
        <a
          className={`duelo-btn${puedeComprar ? "" : " duelo-btn--primary"}`}
          href={descarga.url}
          target="_blank"
          rel="noopener noreferrer"
        >
          {descarga.texto}
        </a>
      )}

      <button
        type="button"
        className="duelo-btn duelo-btn--volver"
        onClick={onVolver}
      >
        Volver
      </button>
    </div>
  );
}