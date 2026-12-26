import { useState } from "react";
import Modal from "./Modal";
import { cursosDisponibles } from "../lib/repasoRecomendado";

export default function CambiarCursosModal({ open, cursos, onCambiar, onClose }) {
  const [elegido, setElegido] = useState(null);

  const cerrar = () => {
    setElegido(null);
    onClose();
  };

  if (!open) return null;

  const otros = cursosDisponibles().filter((n) => !cursos.includes(n));

  return (
    <Modal open onClose={cerrar}>
      <div className="cambiar-cursos">
        <h3 className="cambiar-cursos__titulo">
          {elegido ? `Reemplazar ${elegido} por…` : "¿Qué curso quieres cambiar?"}
        </h3>
        <div className="cambiar-cursos__lista">
          {(elegido ? otros : cursos).map((n) => (
            <button
              key={n}
              type="button"
              className="cambiar-cursos__opcion"
              onClick={() => {
                if (!elegido) return setElegido(n);
                onCambiar(elegido, n);
                cerrar();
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
            onClick={() => setElegido(null)}
          >
            Volver
          </button>
        )}
      </div>
    </Modal>
  );
}
