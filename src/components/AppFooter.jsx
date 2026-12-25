import { useRef, useState } from "react";
import FeedbackModal from "./FeedbackModal";

const URL_PRIVACIDAD = "https://poncedeve.github.io/MarcStudy/privacidad/";
export default function AppFooter() {
  const anio = new Date().getFullYear();
  // Gesto secreto: tocar "MarcStudy" 7 veces seguidas (en menos de
  // 2.5s entre cada toque) dispara un evento global que activa o
  // desactiva el modo de prueba (avanzar de pregunta sin responder).
  // No hay ningún botón ni indicio visible de esto en la interfaz.
  const [feedback, setFeedback] = useState(null); // null | "error" | "consulta"
  const toquesRef = useRef(0);
  const ultimoToqueRef = useRef(0);
  function manejarToqueSecreto() {
    const ahora = Date.now();
    if (ahora - ultimoToqueRef.current > 2500) {
      toquesRef.current = 0;
    }
    ultimoToqueRef.current = ahora;
    toquesRef.current += 1;
    if (toquesRef.current >= 7) {
      toquesRef.current = 0;
      window.dispatchEvent(new Event("mp-toggle"));
    }
  }
  return (
    <footer className="app-footer">
      <p
        className="app-footer__brand"
        onClick={manejarToqueSecreto}
      >
        MarcStudy — Plataforma de aprendizaje
      </p>
      <p className="app-footer__copyright">
        © {anio} JNP 2005. Todos los derechos reservados.
      </p>
      <nav className="app-footer__enlaces" aria-label="Ayuda y privacidad">
        <button type="button" onClick={() => setFeedback("error")}>
          <i className="bi bi-bug" aria-hidden="true"></i> Reportar un problema
        </button>
        <button type="button" onClick={() => setFeedback("consulta")}>
          <i className="bi bi-question-circle" aria-hidden="true"></i> Enviar una consulta
        </button>
        <a href={URL_PRIVACIDAD} target="_blank" rel="noopener noreferrer">
          Política de privacidad
        </a>
      </nav>
      <FeedbackModal tipoInicial={feedback} onClose={() => setFeedback(null)} />
    </footer>
  );
}