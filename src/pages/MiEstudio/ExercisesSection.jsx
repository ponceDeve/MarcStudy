import { useState } from "react";
import DueloModal from "../../components/DueloModal";

export default function ExercisesSection({
  examenPreguntas,
  onModoEstudio,
  temaDuelo,
}) {
  const [modalAbierto, setModalAbierto] = useState(false);

  if (!examenPreguntas || examenPreguntas.length === 0) {
    return null;
  }
  return (
    <>
      <div className="exercises-section">
        <div className="exercises-header">
          <h3 className="exercises-header-title">
            <i className="bi bi-pencil-square" />
            Práctica de Ejercicios
          </h3>
        </div>
        <p className="exercises-description">
          Practica los ejercicios de este tema para reforzar la teoría. Puedes hacerlo a tu ritmo o jugar en multijugador con alguien más.
        </p>
        <div className="exercises-buttons">
          <button
            className="exercises-btn exercises-btn-primary"
            onClick={() => setModalAbierto(true)}
          >
            <i className="bi bi-play-fill exercises-icon" />
            Comenzar Ejercicios
          </button>
        </div>
      </div>
      <DueloModal
        open={modalAbierto}
        onClose={() => setModalAbierto(false)}
        tema={temaDuelo}
        onSolo={() => {
          setModalAbierto(false);
          onModoEstudio("solo_preguntas");
        }}
      />
    </>
  );
}