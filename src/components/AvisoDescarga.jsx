import { esAppInstalada, opcionDescarga } from "../lib/limitesWeb";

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
        <p className="aviso-descarga__texto">Multijugador sin límite y música de fondo.</p>
      </div>
      <a className="aviso-descarga__boton" href={descarga.url} target="_blank" rel="noopener noreferrer">
        <i className="bi bi-download" aria-hidden="true" />
        {descarga.texto}
      </a>
    </aside>
  );
}
