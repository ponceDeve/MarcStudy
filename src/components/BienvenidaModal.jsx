import { useEffect, useRef, useState } from "react";
import { useBotonAtras } from "../lib/botonAtras";
import "../styles/_bienvenida.scss";

const CLAVE = "marcstudy_bienvenida_vista";

function yaVista() {
  try {
    return localStorage.getItem(CLAVE) === "1";
  } catch {
    return false;
  }
}

export default function BienvenidaModal() {
  const [abierta, setAbierta] = useState(() => !yaVista());
  const botonRef = useRef(null);

  // En Android, "atrás" no navega mientras la bienvenida está abierta.
  useBotonAtras(() => abierta);

  useEffect(() => {
    if (!abierta) return undefined;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    botonRef.current?.focus();
    // Los atajos de la app no actúan detrás y el foco no sale del botón.
    const alTeclear = (e) => {
      e.stopPropagation();
      if (e.key === "Tab") {
        e.preventDefault();
        botonRef.current?.focus();
      }
    };
    window.addEventListener("keydown", alTeclear, true);
    return () => {
      document.body.style.overflow = overflow;
      window.removeEventListener("keydown", alTeclear, true);
    };
  }, [abierta]);

  if (!abierta) return null;

  function comenzar() {
    try {
      localStorage.setItem(CLAVE, "1");
    } catch {
      // Sin almacenamiento: se cierra igual.
    }
    setAbierta(false);
  }

  return (
    <div className="welcome-overlay bienvenida">
      <div
        className="welcome-card bienvenida__card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="bienvenida-titulo"
      >
        <div className="welcome-icon-ring">
          <i className="fa-solid fa-graduation-cap" aria-hidden="true" />
        </div>
        <h2 id="bienvenida-titulo" className="welcome-titulo">
          ¡Bienvenido a MarcStudy!
        </h2>
        <p className="welcome-texto">
          Tu espacio para organizar, reforzar y desarrollar tus conocimientos.
        </p>

        <div className="bienvenida__caja">
          <h3>Una aclaración importante</h3>
          <p>
            MarcStudy es una herramienta de apoyo educativo. Sus contenidos están
            diseñados para complementar tu aprendizaje, pero no sustituyen la
            enseñanza de docentes, los libros ni las fuentes académicas.
          </p>
        </div>

        <div className="bienvenida__caja bienvenida__caja--consejo">
          <h3>Nuestro consejo</h3>
          <p>
            Contrasta la información y utiliza diferentes fuentes para construir un
            aprendizaje sólido.
          </p>
        </div>

        <button ref={botonRef} type="button" className="bienvenida__boton" onClick={comenzar}>
          Comenzar a estudiar
        </button>
        <p className="welcome-texto welcome-texto--sutil">¡Muchos éxitos en tus estudios!</p>
      </div>
    </div>
  );
}
