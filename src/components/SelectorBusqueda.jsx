import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { CampoBusqueda, OpcionLista } from "./Buscador";

/* Desplegable con búsqueda (cursos del examen y secciones de un tema). */
export default function SelectorBusqueda({
  opciones,
  seleccionada,
  onSeleccionar,
  placeholder = "Buscar curso...",
  sinSeleccion = "Seleccionar curso",
  sinResultados = "No se encontró ningún curso",
}) {
  const [abierto, setAbierto] = useState(false);
  const [busqueda, setBusqueda] = useState("");
  const [abreArriba, setAbreArriba] = useState(false);
  const selectorRef = useRef(null);

  const actual = opciones.find((o) => o.clave === seleccionada);
  const filtradas = opciones
    .filter((o) => o.nombre.toLowerCase().includes(busqueda.toLowerCase()))
    .sort((a, b) => {
      if (a.clave === seleccionada) return -1;
      if (b.clave === seleccionada) return 1;
      return 0;
    });

  useEffect(() => {
    function manejarClickFuera(event) {
      if (
        selectorRef.current &&
        !selectorRef.current.contains(event.target)
      ) {
        cerrar();
      }
    }
    if (abierto) {
      document.addEventListener("mousedown", manejarClickFuera);
    }
    return () => {
      document.removeEventListener("mousedown", manejarClickFuera);
    };
  }, [abierto]);

  // Si no hay lugar debajo del campo para la lista y sí arriba, se abre hacia arriba.
  useLayoutEffect(() => {
    if (!abierto || !selectorRef.current) return;
    const campo = selectorRef.current.querySelector(".buscador-campo");
    const panel = selectorRef.current.querySelector(".buscador-panel");
    if (!campo || !panel) return;
    const rect = campo.getBoundingClientRect();
    const espacioAbajo = window.innerHeight - rect.bottom;
    const espacioArriba = rect.top;
    const altoPanel = panel.offsetHeight;
    setAbreArriba(
      espacioAbajo < altoPanel + 8 && espacioArriba > espacioAbajo
    );
  }, [abierto, busqueda]);

  function abrir() {
    setBusqueda("");
    setAbierto(true);
  }

  function cerrar() {
    setBusqueda("");
    setAbierto(false);
    setAbreArriba(false);
  }

  return (
    <div
      ref={selectorRef}
      className={`selector-busqueda ${abierto ? "is-abierto" : ""} ${
        abreArriba ? "selector-busqueda--arriba" : ""
      }`}
    >
      {!abierto ? (
        <button
          type="button"
          className="selector-busqueda__control"
          onClick={abrir}
          aria-expanded={false}
          aria-haspopup="listbox"
        >
          {actual?.icono && <i className={actual.icono} aria-hidden="true" />}
          <span>{actual?.nombre || sinSeleccion}</span>
          <i
            className="fa-solid fa-chevron-down selector-busqueda__flecha"
            aria-hidden="true"
          />
        </button>
      ) : (
        <>
          <CampoBusqueda
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            onLimpiar={() => setBusqueda("")}
            onKeyDown={(e) => {
              if (e.key === "Escape") cerrar();
            }}
            placeholder={placeholder}
            aria-label={placeholder.replace("...", "")}
            autoFocus
          />
          <div className="buscador-panel" role="listbox">
            {filtradas.length > 0 ? (
              filtradas.map((o) => (
                <OpcionLista
                  key={o.clave}
                  icono={o.icono}
                  seleccionada={o.clave === seleccionada}
                  role="option"
                  aria-selected={o.clave === seleccionada}
                  onClick={() => {
                    onSeleccionar(o.valor);
                    cerrar();
                  }}
                >
                  {o.nombre}
                </OpcionLista>
              ))
            ) : (
              <div className="buscador-vacio">{sinResultados}</div>
            )}
          </div>
        </>
      )}
    </div>
  );
}