import { useState } from "react";
import Modal from "./Modal";
import { activarLicencia } from "../lib/licencia";
import { URL_COMPRA } from "../lib/configTienda";

const MENSAJES = {
  invalid_key: "No encontramos esa clave. Revisa que esté completa.",
  membership_inactive: "Esa licencia ya no está activa.",
  max_devices: "Esa clave ya se usó en el máximo de dispositivos.",
  red: "No hay conexión con el servidor. Revisa tu internet.",
  sin_servidor: "La activación todavía no está disponible.",
  error: "No se pudo activar. Intenta de nuevo en un momento.",
};

// Pantalla para escribir la clave que entrega Whop al comprar.
export default function ActivarLicenciaModal({ open, onClose }) {
  const [clave, setClave] = useState("");
  const [estado, setEstado] = useState("libre"); // libre | validando | listo
  const [error, setError] = useState("");

  async function activar() {
    const limpia = clave.trim();
    if (!limpia) {
      setError("Escribe tu clave.");
      return;
    }
    setEstado("validando");
    setError("");
    const resultado = await activarLicencia(limpia);
    if (resultado.ok) {
      setEstado("listo");
    } else {
      setEstado("libre");
      setError(MENSAJES[resultado.motivo] || MENSAJES.error);
    }
  }

  function cerrar() {
    setClave("");
    setEstado("libre");
    setError("");
    onClose();
  }

  return (
    <Modal open={open} onClose={cerrar}>
      <div className="duelo-modal">
        {estado === "listo" ? (
          <>
            <h3 className="duelo-titulo">Licencia activada</h3>
            <p className="duelo-ayuda">
              Ya puedes usar toda la app sin límites. Gracias por apoyar el
              proyecto.
            </p>
            <div className="duelo-opciones">
              <button
                type="button"
                className="duelo-btn duelo-btn--primary"
                onClick={() => window.location.reload()}
              >
                Listo
              </button>
            </div>
          </>
        ) : (
          <>
            <h3 className="duelo-titulo">Activar licencia</h3>
            <p className="duelo-ayuda">
              Escribe la clave que recibiste al comprar.
            </p>
            <input
              className="duelo-input"
              value={clave}
              onChange={(e) => setClave(e.target.value)}
              placeholder="Tu clave"
              autoCapitalize="off"
              autoCorrect="off"
              spellCheck={false}
              disabled={estado === "validando"}
            />
            <div className="duelo-opciones">
              <button
                type="button"
                className="duelo-btn duelo-btn--primary"
                onClick={activar}
                disabled={estado === "validando"}
              >
                {estado === "validando" ? "Comprobando…" : "Activar"}
              </button>
              {URL_COMPRA && (
                <a
                  className="duelo-btn"
                  href={URL_COMPRA}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Comprar licencia
                </a>
              )}
              <button
                type="button"
                className="duelo-btn duelo-btn--volver"
                onClick={cerrar}
              >
                Cancelar
              </button>
            </div>
            {error && <p className="duelo-error">{error}</p>}
          </>
        )}
      </div>
    </Modal>
  );
}
