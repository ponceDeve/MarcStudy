import { Link } from "react-router-dom";
import { esAppInstalada, opcionDescarga } from "../lib/limitesWeb";
import { EXIGIR_LICENCIA } from "../lib/configTienda";
import { useDescargaOculta } from "../lib/descargaOculta";

// Invitación a instalar la app. Solo sale en la web, desde Android o Windows
// (los enlaces están en lib/limitesWeb.js).
export default function AvisoDescarga() {
  const oculta = useDescargaOculta();
  const descarga = opcionDescarga();
  if (oculta || esAppInstalada() || !descarga) return null;

  const esAndroid = /Android/i.test(navigator.userAgent);

  return (
    <aside className="aviso-descarga" aria-label="Descargar la app">
      <i className={`bi ${esAndroid ? "bi-android2" : "bi-windows"} aviso-descarga__icono`} aria-hidden="true" />
      <div className="aviso-descarga__info">
        <p className="aviso-descarga__titulo">
          MarcStudy para {esAndroid ? "tu celular" : "tu computadora"}
        </p>
        <p className="aviso-descarga__texto">
          {EXIGIR_LICENCIA
            ? "Con licencia: duelos sin límite y música de fondo. El contenido educativo sigue gratis en la web."
            : "Instálala y usa funciones que la web no tiene: duelos sin límite y música de fondo. Es gratis."}
        </p>
      </div>
      <Link className="aviso-descarga__boton" to="/licencia">
        <i className="bi bi-download" aria-hidden="true" />
        {EXIGIR_LICENCIA ? "Ver licencia" : "Descargar"}
      </Link>
    </aside>
  );
}