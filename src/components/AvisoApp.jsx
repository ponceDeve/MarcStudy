import Modal from "./Modal";
import AccionesApp, { hayCaminoApp, fraseInvitacion } from "./AccionesApp";

// Aviso "esto es completo en la app con licencia". Usa los mismos estilos que
// el modal del duelo.
export default function AvisoApp({
  open,
  onClose,
  titulo = "Disponible en la app",
  texto,
}) {
  return (
    <Modal open={open} onClose={onClose}>
      <div className="duelo-modal">
        <h3 className="duelo-titulo">{titulo}</h3>
        <p className="duelo-ayuda">
          {texto}
          {hayCaminoApp() && fraseInvitacion()}
        </p>
        <AccionesApp onVolver={onClose} />
      </div>
    </Modal>
  );
}
