// Aviso del chat al consultar con ChatGPT. Se dibuja dentro del chat: así,
// tocarlo no cuenta como "clic fuera" y el chat no se cierra.
export default function ToastChatGpt({ copiado, onAbrir, onCerrar }) {
  return (
    <div
      className={`toast-chatgpt ${copiado ? "" : "toast-chatgpt--error"}`}
      role={copiado ? "status" : "alert"}
    >
      <div className="toast-chatgpt__texto">
        <strong>
          {copiado ? "Pregunta copiada al portapapeles" : "No se pudo copiar la pregunta"}
        </strong>
        <span>{copiado ? "Abriendo ChatGPT..." : "Inténtalo de nuevo."}</span>
      </div>
      {copiado && (
        <button type="button" className="toast-chatgpt__abrir" onClick={onAbrir}>
          Abrir ChatGPT
        </button>
      )}
      <button
        type="button"
        className="toast-chatgpt__cerrar"
        onClick={onCerrar}
        aria-label="Cerrar aviso"
        title="Cerrar"
      >
        <i className="fa-solid fa-xmark" aria-hidden="true" />
      </button>
    </div>
  );
}
