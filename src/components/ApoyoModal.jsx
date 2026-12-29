import { useState } from "react";
import Modal from "./Modal";
import "../styles/_apoyo.scss";

// public/imagenes/yape/yape_qr.png se sirve desde la base de la app (/MarcStudy/).
const YAPE_QR = `${import.meta.env.BASE_URL}imagenes/yape/yape_qr.png`;

// Modal de apoyo (donación opcional por Yape). Se controla desde fuera con
// `open` y `onClose`.
// Orden: título > explicación > QR (protagonista) > instrucción > cierre.
export default function ApoyoModal({ open, onClose }) {
  return (
    <Modal open={open} onClose={onClose}>
      <div className="apoyo">
        <header className="apoyo__cabecera">
          <h2 className="apoyo__titulo">Apoya el proyecto</h2>
          <p className="apoyo__intro">
            MarcStudy es gratuito. Apoyarlo es voluntario, nunca es obligatorio.
          </p>
        </header>

        <div className="apoyo__pago">
          <img
            src={YAPE_QR}
            alt="Código QR de Yape"
            className="apoyo__qr"
            width="220"
            height="220"
          />
          <p className="apoyo__instruccion">Escanea el código QR para apoyar</p>
        </div>

        <p className="apoyo__cierre">
          Tu aporte ayuda a mantener y mejorar MarcStudy. ¡Gracias!
        </p>
      </div>
    </Modal>
  );
}

// Botón listo para usar en cualquier lugar. Trae su propio estado:
//   <ApoyoBoton className="mi-clase">Apoya el proyecto</ApoyoBoton>
export function ApoyoBoton({ className = "", children }) {
  const [abierto, setAbierto] = useState(false);

  return (
    <>
      <button type="button" className={className} onClick={() => setAbierto(true)}>
        {children ?? "Apoya el proyecto"}
      </button>
      <ApoyoModal open={abierto} onClose={() => setAbierto(false)} />
    </>
  );
}
