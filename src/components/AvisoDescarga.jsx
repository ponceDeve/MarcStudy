import { esAppInstalada, opcionDescarga } from "../lib/limitesWeb";
import { BASE_URL_LICENCIA } from "../lib/configTienda";

// Invitación a instalar la app. Solo sale en la web, desde Android o Windows
// (los enlaces están en lib/limitesWeb.js).
export default function AvisoDescarga() {
  const descarga = opcionDescarga();
  if (esAppInstalada() || !descarga) return null;

  const esAndroid = /Android/i.test(navigator.userAgent);

  return (
    <aside className="aviso-descarga" aria-label="Descargar la app">
      <i className={`bi ${esAndroid ? "bi-android2" : "bi-windows"} aviso-descarga__icono`} aria-hidden="true" />
      <div className="aviso-descarga__info">
        <p className="aviso-descarga__titulo">
          MarcStudy para {esAndroid ? "tu celular" : "tu computadora"}
        </p>
        <p className="aviso-descarga__texto">
          Con licencia: duelos sin límite y música de fondo. El contenido
          educativo sigue gratis en la web.
        </p>
      </div>
      <a className="aviso-descarga__boton" href={BASE_URL_LICENCIA}>
        <i className="bi bi-download" aria-hidden="true" />
        Ver licencia
      </a>
    </aside>
  );
}
