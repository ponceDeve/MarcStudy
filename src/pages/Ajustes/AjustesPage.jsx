import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import AppHeader from "../../components/AppHeader";
import { useMusicaFondo } from "../../lib/musicaFondo";
import { APP_PAGO } from "../../lib/plataforma";
import { tieneLicencia } from "../../lib/licencia";
import { esAppInstalada } from "../../lib/limitesWeb";
import { buscarActualizacion } from "../../lib/version";
import ApoyoModal from "../../components/ApoyoModal";

// Pantalla de Ajustes para el celular. En escritorio se usa el desplegable del encabezado.
export default function AjustesPage() {
  const navigate = useNavigate();
  const [apoyoAbierto, setApoyoAbierto] = useState(false);
  const { musicaOn, alternarMusica } = useMusicaFondo();
  const [pantallaCompleta, setPantallaCompleta] = useState(() => !!document.fullscreenElement);

  useEffect(() => {
    const alCambiar = () => setPantallaCompleta(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", alCambiar);
    return () => document.removeEventListener("fullscreenchange", alCambiar);
  }, []);

  const alternarPantalla = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.();
    }
  };

  // Vuelve a la pantalla anterior; si se abrió directo, va al inicio.
  const volver = () => {
    if (window.history.state?.idx > 0) navigate(-1);
    else navigate("/");
  };

  return (
    <>
      <AppHeader section="ajustes" />
      <main className="ajustes-page">
        <button
          type="button"
          className="ajustes-page__atras"
          onClick={volver}
          aria-label="Volver"
          title="Volver"
        >
          <i className="fa-solid fa-arrow-left" aria-hidden="true" />
        </button>
        <h1 className="ajustes-page__subtitulo">Ajustes</h1>
        <ul className="ajustes-page__lista">
          <li>
            <button type="button" className="ajustes-page__item" onClick={alternarPantalla}>
              <i className={`fa-solid ${pantallaCompleta ? "fa-compress" : "fa-expand"}`} aria-hidden="true" />
              <span>{pantallaCompleta ? "Minimizar" : "Pantalla completa"}</span>
            </button>
          </li>
          {APP_PAGO && tieneLicencia() && (
            <li>
              <button type="button" className="ajustes-page__item" onClick={alternarMusica}>
                <i
                  className={`fa-solid ${musicaOn ? "fa-volume-high" : "fa-volume-xmark"}`}
                  aria-hidden="true"
                />
                <span>{musicaOn ? "Silenciar música" : "Activar música"}</span>
              </button>
            </li>
          )}
          {esAppInstalada() && (
            <li>
              <button type="button" className="ajustes-page__item" onClick={buscarActualizacion}>
                <i className="fa-solid fa-cloud-arrow-down" aria-hidden="true" />
                <span>Buscar actualización</span>
              </button>
            </li>
          )}
          <li>
            <button type="button" className="ajustes-page__item" onClick={() => setApoyoAbierto(true)}>
              <i className="fa-solid fa-heart" aria-hidden="true" />
              <span>Apoya el proyecto</span>
            </button>
          </li>
        </ul>
        <ApoyoModal open={apoyoAbierto} onClose={() => setApoyoAbierto(false)} />
      </main>
    </>
  );
}