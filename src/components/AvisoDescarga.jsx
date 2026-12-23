import { Link } from "react-router-dom";
import { esAppInstalada, opcionDescarga } from "../lib/limitesWeb";
import { EXIGIR_LICENCIA } from "../lib/configTienda";

// Invitación a instalar la app y ver sus beneficios. Sale siempre en la web
// (los enlaces de descarga están en lib/limitesWeb.js; la página /licencia
// explica qué hacer si el dispositivo no es Android ni Windows).
export default function AvisoDescarga() {
  const descarga = opcionDescarga();
  if (esAppInstalada()) return null;

  const esAndroid = /Android/i.test(navigator.userAgent);

  return (
    <aside className="aviso-descarga" aria-label="Descargar la app">
      <i className={`bi ${descarga ? (esAndroid ? "bi-android2" : "bi-windows") : "bi-phone"} aviso-descarga__icono`} aria-hidden="true" />
      <div className="aviso-descarga__info">
        <p className="aviso-descarga__titulo">
          {descarga ? `MarcStudy para ${esAndroid ? "tu celular" : "tu computadora"}` : "MarcStudy App"}
        </p>
        <p className="aviso-descarga__texto">
          {esAndroid
            ? "Próximamente en Play Store."
            : EXIGIR_LICENCIA
            ? "Con licencia: duelos sin límite y música de fondo. El contenido educativo sigue gratis en la web."
            : "Instálala y usa funciones que la web no tiene: duelos sin límite y música de fondo. Es gratis."}
        </p>
      </div>
      <Link className="aviso-descarga__boton" to="/licencia">
        <i className="bi bi-download" aria-hidden="true" />
        Ver beneficios
      </Link>
    </aside>
  );
}