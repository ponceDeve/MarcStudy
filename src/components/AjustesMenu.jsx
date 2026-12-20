import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import ApoyoModal from "./ApoyoModal";
import { APP_PAGO } from "../lib/plataforma";

// Ajustes: abre el mismo panel lateral que el menú (topbar__drawer), para que
// se vea igual en la barra de escritorio y en la de celular.
// Recibe `controles` con { key, label, atajo, icon, onClick }.
export default function AjustesMenu({ controles }) {
  const [abierto, setAbierto] = useState(false);
  const [apoyoAbierto, setApoyoAbierto] = useState(false);

  useEffect(() => {
    if (!abierto) return;
    function alTecla(e) {
      if (e.key === "Escape") setAbierto(false);
    }
    document.addEventListener("keydown", alTecla);
    return () => document.removeEventListener("keydown", alTecla);
  }, [abierto]);

  const cerrar = () => setAbierto(false);

  return (
    <div className="ajustes-menu">
      <button
        type="button"
        className="topbar__nav-btn ajustes-menu__btn"
        onClick={() => setAbierto(true)}
        title="Ajustes"
        aria-label="Ajustes"
        aria-haspopup="dialog"
        aria-expanded={abierto}
      >
        <i className="fa-solid fa-sliders topbar__btn-icon" />
        <span className="topbar__btn-title">Ajustes</span>
      </button>

      {createPortal(
        <>
          {abierto && (
            <div className="offcanvas-backdrop fade show" onClick={cerrar} />
          )}
          <div
            className={`offcanvas offcanvas-end topbar__drawer ${abierto ? "show" : ""}`}
            tabIndex="-1"
            aria-hidden={!abierto}
          >
            <div className="offcanvas-header topbar__drawer-header">
              <div className="topbar__drawer-titulo-grupo">
                <h3 className="offcanvas-title topbar__drawer-title">Ajustes</h3>
              </div>
              <button
                type="button"
                className="topbar__drawer-close"
                onClick={cerrar}
                aria-label="Cerrar"
              >
                <i className="fa-solid fa-times" />
              </button>
            </div>
            <div className="offcanvas-body topbar__drawer-list">
              {controles.map((c) => (
                <button
                  key={c.key}
                  type="button"
                  className="topbar__drawer-item"
                  onClick={() => {
                    c.onClick();
                    cerrar();
                  }}
                >
                  <span className="topbar__drawer-item-label">
                    {c.label}
                    {c.atajo && ` (${c.atajo})`}
                  </span>
                  <i className={`${c.icon} topbar__drawer-item-icon`} />
                </button>
              ))}
              {/* Donación con Yape solo en la web. En Microsoft Store y Google Play no se permite. */}
              {!APP_PAGO && (
                <button
                  type="button"
                  className="topbar__drawer-item"
                  onClick={() => {
                    cerrar();
                    setApoyoAbierto(true);
                  }}
                >
                  <span className="topbar__drawer-item-label">Apoya el proyecto</span>
                  <i className="fa-solid fa-heart topbar__drawer-item-icon" />
                </button>
              )}
            </div>
          </div>
        </>,
        document.body
      )}

      <ApoyoModal open={apoyoAbierto} onClose={() => setApoyoAbierto(false)} />
    </div>
  );
}