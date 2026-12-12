import { useState, useRef, useEffect } from "react";
import Modal from "./Modal";
import "../styles/apoyo.scss";

const YAPE_NUMERO = "929163403";
const YAPE_VISIBLE = "929 163 403";

// La app vive en /MarcStudy/, así que la imagen de public/ no se pide a
// "/yape.png" sino a "/MarcStudy/yape.png". BASE_URL ya trae esa base.
//
// VITE (vite.config.js con base: "/MarcStudy/"):
const YAPE_IMG = `${import.meta.env.BASE_URL}yape.png`;
//
// Si usas CREATE REACT APP (homepage en package.json), borra la línea de
// arriba y usa esta:
// const YAPE_IMG = `${process.env.PUBLIC_URL}/yape.png`;

// Desplegable de ajustes secundarios (pantalla completa, música, tema).
// Recibe la lista `controles` con { key, label, atajo, icon, onClick } y se
// usa igual en AppHeader.jsx y en TopBar.jsx.
// Al final del desplegable va "Apoya el proyecto" (donación opcional por Yape).
export default function AjustesMenu({ controles }) {
  const [abierto, setAbierto] = useState(false);
  const [apoyoAbierto, setApoyoAbierto] = useState(false);
  const [copiado, setCopiado] = useState(false);

  const refRaiz = useRef(null);
  const refTimer = useRef(null);

  useEffect(() => {
    if (!abierto) return;

    function alClicFuera(e) {
      if (refRaiz.current && !refRaiz.current.contains(e.target)) {
        setAbierto(false);
      }
    }

    function alTecla(e) {
      if (e.key === "Escape") setAbierto(false);
    }

    document.addEventListener("pointerdown", alClicFuera);
    document.addEventListener("keydown", alTecla);

    return () => {
      document.removeEventListener("pointerdown", alClicFuera);
      document.removeEventListener("keydown", alTecla);
    };
  }, [abierto]);

  useEffect(() => {
    return () => clearTimeout(refTimer.current);
  }, []);

  async function copiarNumero() {
    try {
      await navigator.clipboard.writeText(YAPE_NUMERO);
    } catch {
      // Respaldo para navegadores o WebViews sin portapapeles moderno.
      const t = document.createElement("textarea");
      t.value = YAPE_NUMERO;
      t.style.position = "fixed";
      t.style.opacity = "0";

      document.body.appendChild(t);
      t.select();

      try {
        document.execCommand("copy");
      } catch {
        // Si tampoco funciona, el número queda visible para copiarlo a mano.
      }

      document.body.removeChild(t);
    }

    setCopiado(true);
    clearTimeout(refTimer.current);

    refTimer.current = setTimeout(() => {
      setCopiado(false);
    }, 2000);
  }

  function cerrarApoyo() {
    setApoyoAbierto(false);
    setCopiado(false);
  }

  return (
    <div className="ajustes-menu" ref={refRaiz}>
      <button
        type="button"
        className="topbar__nav-btn ajustes-menu__btn"
        onClick={() => setAbierto((v) => !v)}
        title="Ajustes"
        aria-label="Ajustes"
        aria-haspopup="menu"
        aria-expanded={abierto}
      >
        <i className="fa-solid fa-sliders topbar__btn-icon" />
        <span className="topbar__btn-title">Ajustes</span>
      </button>

      {abierto && (
        <div className="ajustes-menu__panel" role="menu">
          {controles.map((c) => (
            <button
              key={c.key}
              type="button"
              role="menuitem"
              className="ajustes-menu__item"
              onClick={() => {
                c.onClick();
                setAbierto(false);
              }}
            >
              <i className={`${c.icon} ajustes-menu__icon`} />
              <span className="ajustes-menu__label">{c.label}</span>
              {c.atajo && (
                <kbd className="topbar__atajo">({c.atajo})</kbd>
              )}
            </button>
          ))}

          <button
            type="button"
            role="menuitem"
            className="ajustes-menu__item"
            onClick={() => {
              setApoyoAbierto(true);
              setAbierto(false);
            }}
          >
            <i className="fa-solid fa-heart ajustes-menu__icon" />
            <span className="ajustes-menu__label">
              Apoya el proyecto
            </span>
          </button>
        </div>
      )}

      <Modal open={apoyoAbierto} onClose={cerrarApoyo}>
        <div className="apoyo">
          <img
            src={YAPE_IMG}
            alt="Personaje de Yape"
            className="apoyo__logo"
          />

          <h2 className="apoyo__titulo">
            Apoya el proyecto
          </h2>

          <div className="apoyo__numero">
            <span className="apoyo__numero-etiqueta">Yape</span>
            <strong className="apoyo__numero-valor">
              {YAPE_VISIBLE}
            </strong>
          </div>

          <button
            type="button"
            className="apoyo__copiar"
            onClick={copiarNumero}
          >
            <i
              className={`fa-solid ${
                copiado ? "fa-check" : "fa-copy"
              } apoyo__copiar-icono`}
            />
            {copiado ? "Número copiado" : "Copiar número"}
          </button>

          <p className="apoyo__texto">
            MarcStudy es gratis y lo hago con mucho cariño. Si te está
            ayudando, un Yape me ayuda a seguir mejorando. ¡Gracias!
          </p>
        </div>
      </Modal>
    </div>
  );
}