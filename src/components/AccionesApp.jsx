import {
  esAppInstalada,
  opcionDescarga,
  abrirActivacion,
} from "../lib/limitesWeb";
import { Link } from "react-router-dom";
import { URL_COMPRA } from "../lib/configTienda";

// ¿Hay algo que ofrecerle a esta persona? (activar, comprar o descargar)
export function hayCaminoApp() {
  return esAppInstalada() || !!opcionDescarga();
}

// Frase que se agrega al final de los avisos.
export function fraseInvitacion() {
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
  const descarga = opcionDescarga();
  const puedeComprar = !!URL_COMPRA && (enApp || !!descarga);

  return (
    <div className="duelo-opciones">
      {enApp && (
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

      {!enApp && descarga && (
        <a
          className="duelo-btn"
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
