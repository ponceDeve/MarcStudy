import Modal from "./Modal";
import { opcionDescarga } from "../lib/limitesWeb";

// Aviso "esto es completo en la app". Ofrece el APK en celulares Android y el
// EXE en computadoras con Windows (los enlaces están en lib/limitesWeb.js).
// Usa los mismos estilos que el modal del duelo.
export default function AvisoApp({
  open,
  onClose,
  titulo = "Disponible en la app",
  texto,
}) {
  const descarga = opcionDescarga();

  return (
    <Modal open={open} onClose={onClose}>
      <div className="duelo-modal">
        <h3 className="duelo-titulo">{titulo}</h3>
        <p className="duelo-ayuda">
          {texto}
          {descarga && " Descarga la app para usarlo."}
        </p>
        <div className="duelo-opciones">
          {descarga && (
            <a
              className="duelo-btn duelo-btn--primary"
              href={descarga.url}
              target="_blank"
              rel="noopener noreferrer"
            >
              {descarga.texto}
            </a>
          )}
          <button
            type="button"
            className="duelo-btn duelo-btn--volver"
            onClick={onClose}
          >
            Volver
          </button>
        </div>
      </div>
    </Modal>
  );
}
