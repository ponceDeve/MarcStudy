import { useState } from "react";
import Modal from "./Modal";
import "../styles/apoyo.scss";

// public/imagenes/yape/yape_qr.png se sirve desde la base de la app (/MarcStudy/).
const YAPE_QR = `${import.meta.env.BASE_URL}imagenes/yape/yape_qr.png`;

// Modal de apoyo (donación opcional por Yape). Se controla desde fuera con
// `open` y `onClose`.
export default function ApoyoModal({ open, onClose }) {
  return (
    <Modal open={open} onClose={onClose}>
      <div className="apoyo">
        <h2 className="apoyo__titulo">Apoya el proyecto</h2>

        <img
          src={YAPE_QR}
          alt="Código QR de Yape"
          className="apoyo__qr"
          width="200"
          height="200"
        />

        <p className="apoyo__texto">
          MarcStudy es gratis y no es necesario apoyarlo. Si te sirve para
          estudiar y quieres ayudarnos a mantenerlo y a agregar más temas,
          un Yape es bienvenido. ¡Gracias!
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