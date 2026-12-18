import { useState, useRef, useEffect } from "react";
import Modal from "./Modal";
import "../styles/apoyo.scss";

const YAPE_NUMERO = "929163403";
const YAPE_VISIBLE = "929 163 403";

// La app vive en /MarcStudy/, así que la imagen de public/ no se pide a
// "/yape.png" sino a "/MarcStudy/yape.png". BASE_URL ya trae esa base.
//
// VITE (vite.config.js con base: "/MarcStudy/"):
const YAPE_IMG = `${import.meta.env.BASE_URL}yape.png`;
//
// Si usas CREATE REACT APP, borra la línea de arriba y usa esta:
// const YAPE_IMG = `${process.env.PUBLIC_URL}/yape.png`;

// Modal de apoyo (donación opcional por Yape). Se controla desde fuera con
// `open` y `onClose`.
export default function ApoyoModal({ open, onClose }) {
  const [copiado, setCopiado] = useState(false);
  const refTimer = useRef(null);

  useEffect(() => {
    return () => clearTimeout(refTimer.current);
  }, []);

  // Al cerrar el modal se reinicia el estado "copiado".
  useEffect(() => {
    if (!open) setCopiado(false);
  }, [open]);

  async function copiarNumero() {
    try {
      await navigator.clipboard.writeText(YAPE_NUMERO);
    } catch {
      // Respaldo para navegadores o WebViews sin portapapeles moderno.
      const t = document.createElement("textarea");
      t.value = YAPE_NUMERO;
      t.style.position = "fixed";
      t.style.opacity = "0";

      document.body.appendChild(t);
      t.select();

      try {
        document.execCommand("copy");
      } catch {
        // Si tampoco funciona, el número queda visible para copiarlo a mano.
      }

      document.body.removeChild(t);
    }

    setCopiado(true);
    clearTimeout(refTimer.current);

    refTimer.current = setTimeout(() => {
      setCopiado(false);
    }, 2000);
  }

  return (
    <Modal open={open} onClose={onClose}>
      <div className="apoyo">
        <img
          src={YAPE_IMG}
          alt="Personaje de Yape"
          className="apoyo__logo"
        />

        <h2 className="apoyo__titulo">Apoya el proyecto</h2>

        <div className="apoyo__numero">
          <span className="apoyo__numero-etiqueta">Yape</span>
          <strong className="apoyo__numero-valor">{YAPE_VISIBLE}</strong>
        </div>

        <button
          type="button"
          className="apoyo__copiar"
          onClick={copiarNumero}
        >
          <i
            className={`fa-solid ${
              copiado ? "fa-check" : "fa-copy"
            } apoyo__copiar-icono`}
          />
          {copiado ? "Número copiado" : "Copiar número"}
        </button>

        <p className="apoyo__texto">
          MarcStudy es gratis. Si te sirve para estudiar, un Yape ayuda
          a mantenerlo y a agregar más temas. Gracias.
        </p>
      </div>
    </Modal>
  );
}

// Botón listo para usar en cualquier lugar (perfil, footer...). Trae su
// propio estado, así que no hay que manejar nada afuera:
//   <ApoyoBoton className="mi-clase">Apoya el proyecto</ApoyoBoton>
export function ApoyoBoton({ className = "", children }) {
  const [abierto, setAbierto] = useState(false);

  return (
    <>
      <button
        type="button"
        className={className}
        onClick={() => setAbierto(true)}
      >
        {children ?? "Apoya el proyecto"}
      </button>

      <ApoyoModal open={abierto} onClose={() => setAbierto(false)} />
    </>
  );
}
