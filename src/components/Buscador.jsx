import { forwardRef, useImperativeHandle, useRef } from "react";

/* Iconos por curso: los mismos en el simulacro y en los buscadores. */
export const ICONO_CURSO = {
  RVE: "bi-chat-left-text",
  RMA: "bi-calculator",
  ARI: "bi-123",
  GEM: "bi-bounding-box",
  ALG: "bi-asterisk",
  TRI: "bi-triangle",
  LEN: "bi-fonts",
  LIT: "bi-book",
  PSI: "bi-people",
  CIV: "bi-bank",
  HPE: "bi-flag",
  HIS: "bi-globe-americas",
  GEO: "bi-map",
  ECO: "bi-currency-dollar",
  FIL: "bi-lightbulb",
  FIS: "bi-magnet",
  QUI: "bi-droplet",
  BIO: "bi-flower1",
};

const CODIGO_POR_NOMBRE = {
  "habilidad verbal": "RVE",
  "habilidad logico matematico": "RMA",
  "habilidad logico-matematica": "RMA",
  aritmetica: "ARI",
  geometria: "GEM",
  algebra: "ALG",
  trigonometria: "TRI",
  lenguaje: "LEN",
  literatura: "LIT",
  psicologia: "PSI",
  "educacion civica": "CIV",
  "historia del peru": "HPE",
  "historia universal": "HIS",
  geografia: "GEO",
  economia: "ECO",
  filosofia: "FIL",
  fisica: "FIS",
  quimica: "QUI",
  biologia: "BIO",
};

/* Clase completa del icono a partir del nombre del curso. */
export function iconoDeCurso(nombre) {
  const clave = (nombre || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase();
  if (clave === "ingles") return "bi bi-translate";
  return `bi ${ICONO_CURSO[CODIGO_POR_NOMBRE[clave]] || "bi-journal-bookmark"}`;
}

/* Campo de búsqueda común de cursos y temas. */
export const CampoBusqueda = forwardRef(function CampoBusqueda(
  { value, onLimpiar, onBuscar, ...props },
  ref
) {
  const inputRef = useRef(null);
  useImperativeHandle(ref, () => inputRef.current);

  const lupa = <i className="fa-solid fa-magnifying-glass" aria-hidden="true" />;
  const noQuitarFoco = (e) => {
    e.preventDefault();
    e.stopPropagation();
  };

  return (
    <div className="buscador-campo">
      {onBuscar ? (
        <button
          type="button"
          className="buscador-campo__lupa"
          aria-label="Buscar"
          onMouseDown={noQuitarFoco}
          onClick={onBuscar}
        >
          {lupa}
        </button>
      ) : (
        <span className="buscador-campo__lupa">{lupa}</span>
      )}
      <input
        {...props}
        ref={inputRef}
        type="search"
        autoComplete="off"
        value={value}
        className="buscador-campo__input"
      />
      {value !== "" && (
        <button
          type="button"
          className="buscador-campo__limpiar"
          aria-label="Limpiar búsqueda"
          onMouseDown={noQuitarFoco}
          onClick={(e) => {
            e.stopPropagation();
            onLimpiar();
            inputRef.current?.focus();
          }}
        >
          <i className="fa-solid fa-xmark" aria-hidden="true" />
        </button>
      )}
    </div>
  );
});

/* Fila seleccionable de curso, tema o sección. */
export function OpcionLista({
  numero,
  icono,
  variante,
  enfocada,
  seleccionada,
  flecha,
  children,
  ...props
}) {
  return (
    <button
      type="button"
      {...props}
      className={[
        "buscador-opcion",
        variante && `buscador-opcion--${variante}`,
        enfocada && "is-focused",
        seleccionada && "is-seleccionado",
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {icono ? (
        <i className={`buscador-opcion__marca ${icono}`} aria-hidden="true" />
      ) : numero !== undefined ? (
        <span className="buscador-opcion__marca">{numero}</span>
      ) : null}
      <span className="buscador-opcion__texto">{children}</span>
      {(seleccionada || flecha) && (
        <i
          className={`buscador-opcion__fin fa-solid ${
            seleccionada ? "fa-check" : "fa-chevron-right"
          }`}
          aria-hidden="true"
        />
      )}
    </button>
  );
}