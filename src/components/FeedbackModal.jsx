import { useEffect, useRef, useState } from "react";
import Modal from "./Modal";
import { enviarReporte, nuevoIdReporte } from "../lib/feedback";
import "../styles/feedback.scss";

const VACIO = { asunto: "", descripcion: "", correo: "" };
const TIPOS = [
  { id: "error", texto: "Error", icono: "bi-bug" },
  { id: "consulta", texto: "Consulta", icono: "bi-question-circle" },
];

function validar({ asunto, descripcion, correo }) {
  const errores = {};
  if (asunto.trim().length < 4) errores.asunto = "Escribe un asunto de al menos 4 caracteres.";
  if (descripcion.trim().length < 10) errores.descripcion = "Describe con al menos 10 caracteres.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo.trim()))
    errores.correo = "Escribe un correo válido para poder responderte.";
  return errores;
}

export default function FeedbackModal({ tipoInicial, onClose }) {
  const open = tipoInicial !== null;
  const [tipo, setTipo] = useState("error");
  const [datos, setDatos] = useState(VACIO);
  const [errores, setErrores] = useState({});
  const [estado, setEstado] = useState("editando"); // editando | enviando | enviado | fallo
  const idRef = useRef(null);
  const enviandoRef = useRef(false);
  const formRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    setTipo(tipoInicial);
    const anterior = document.activeElement;
    const tecla = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", tecla);
    formRef.current?.querySelector("#fb-asunto")?.focus();
    return () => {
      window.removeEventListener("keydown", tecla);
      anterior?.focus?.();
    };
  }, [open]);

  function cerrar() {
    if (estado === "enviado") setEstado("editando");
    onClose();
  }

  function cambiar(e) {
    const { name, value } = e.target;
    setDatos((d) => ({ ...d, [name]: value }));
    setErrores((x) => ({ ...x, [name]: undefined }));
  }

  async function enviar(e) {
    e.preventDefault();
    if (enviandoRef.current) return;
    const nuevos = validar(datos);
    setErrores(nuevos);
    const primero = Object.keys(nuevos)[0];
    if (primero) {
      formRef.current.elements[primero].focus();
      return;
    }
    enviandoRef.current = true;
    setEstado("enviando");
    try {
      idRef.current ??= nuevoIdReporte();
      await enviarReporte(idRef.current, {
        tipo,
        asunto: datos.asunto.trim(),
        descripcion: datos.descripcion.trim(),
        correo: datos.correo.trim(),
      });
      idRef.current = null;
      setDatos(VACIO);
      setEstado("enviado");
    } catch (error) {
      console.error("No se pudo enviar el reporte:", error);
      setEstado("fallo");
    } finally {
      enviandoRef.current = false;
    }
  }

  // Función (no componente) para que el campo no pierda el foco al escribir.
  const campo = (name, etiqueta, max, extra = {}) => {
    const Control = extra.rows ? "textarea" : "input";
    return (
      <div className="feedback__campo">
        <label htmlFor={`fb-${name}`}>{etiqueta}</label>
        <Control
          id={`fb-${name}`}
          name={name}
          type={extra.rows ? undefined : "text"}
          value={datos[name]}
          onChange={cambiar}
          maxLength={max}
          aria-invalid={!!errores[name]}
          aria-describedby={errores[name] ? `fb-${name}-error` : undefined}
          {...extra}
        />
        {errores[name] && (
          <p className="feedback__error" id={`fb-${name}-error`} role="alert">
            {errores[name]}
          </p>
        )}
      </div>
    );
  };

  return (
    <Modal open={open} onClose={cerrar} wide>
      {estado === "enviado" ? (
        <div className="feedback feedback--enviado" role="status">
          <i className="bi bi-check-circle" aria-hidden="true"></i>
          <h2>¡Gracias! Lo recibimos</h2>
          <p>Tu comentario nos ayuda a mejorar MarcStudy.</p>
          <button type="button" className="feedback__enviar" onClick={cerrar}>
            Cerrar
          </button>
        </div>
      ) : (
        <form className="feedback" ref={formRef} onSubmit={enviar} noValidate>
          <h2>{tipo === "error" ? "Reportar un problema" : "Enviar una consulta"}</h2>
          <p className="feedback__nota">Los campos con * son obligatorios.</p>
          <fieldset className="feedback__tipos">
            <legend>Tipo de comentario *</legend>
            {TIPOS.map((t) => (
              <label key={t.id}>
                <input
                  type="radio"
                  name="tipo"
                  checked={tipo === t.id}
                  onChange={() => setTipo(t.id)}
                />
                <span>
                  <i className={`bi ${t.icono}`} aria-hidden="true"></i> {t.texto}
                </span>
              </label>
            ))}
          </fieldset>
          {campo("asunto", "Asunto *", 100, { required: true })}
          {campo("descripcion", "Descripción *", 2000, {
            required: true,
            rows: 5,
            placeholder:
              tipo === "error"
                ? "¿Qué estabas haciendo y qué pasó?"
                : "¿Qué quieres consultarnos?",
          })}
          {campo("correo", "Correo * (para responderte)", 120, {
            required: true,
            type: "email",
            autoComplete: "email",
          })}
          {estado === "fallo" && (
            <p className="feedback__error" role="alert">
              No pudimos enviarlo. Revisa tu conexión e inténtalo otra vez; tu texto sigue aquí.
            </p>
          )}
          <button type="submit" className="feedback__enviar" disabled={estado === "enviando"}>
            {estado === "enviando" ? "Enviando…" : "Enviar"}
          </button>
        </form>
      )}
    </Modal>
  );
}
