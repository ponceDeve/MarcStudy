import { useState } from "react";
import Modal from "./Modal";
import { buscarConPuntaje } from "../lib/buscador";
import { cursosDisponibles } from "../lib/repasoRecomendado";

export default function CambiarCursosModal({ open, cursos, onCambiar, onClose }) {
  const [elegido, setElegido] = useState(null);
  const [texto, setTexto] = useState("");

  const cerrar = () => {
    setElegido(null);
    setTexto("");
    onClose();
  };

  if (!open) return null;

  const otros = cursosDisponibles().filter((n) => !cursos.includes(n));
  const resultados = texto.trim()
    ? buscarConPuntaje(otros, texto, (n) => n)
    : otros;

  const reemplazar = (nuevo) => {
    onCambiar(elegido, nuevo);
    cerrar();
  };

  return (
    <Modal open onClose={cerrar}>
      <div className="cambiar-cursos">
        <h3 className="cambiar-cursos__titulo">
          {elegido ? `Reemplazar ${elegido} por…` : "¿Qué curso quieres cambiar?"}
        </h3>
        {elegido && (
          <input
            type="search"
            className="cambiar-cursos__buscar"
            placeholder="Buscar curso..."
            aria-label="Buscar curso"
            autoComplete="off"
            autoFocus
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && texto.trim() && resultados.length > 0) {
                reemplazar(resultados[0]);
              }
            }}
          />
        )}
        {elegido && resultados.length === 0 && <p>Curso no encontrado</p>}
        <div className="cambiar-cursos__lista">
          {(elegido ? resultados : cursos).map((n) => (
            <button
              key={n}
              type="button"
              className="cambiar-cursos__opcion"
              onClick={() => {
                if (!elegido) return setElegido(n);
                reemplazar(n);
              }}
            >
              {n}
            </button>
          ))}
        </div>
        {elegido && (
          <button
            type="button"
            className="cambiar-cursos__volver"
            onClick={() => {
              setElegido(null);
              setTexto("");
            }}
          >
            Volver
          </button>
        )}
      </div>
    </Modal>
  );
}
