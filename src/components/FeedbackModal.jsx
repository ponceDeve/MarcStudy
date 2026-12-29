import { useEffect, useRef, useState } from "react";
import Modal from "./Modal";
import { enviarReporte, nuevoIdReporte } from "../lib/feedback";
import "../styles/_feedback.scss";

const VACIO = { asunto: "", descripcion: "", correo: "" };
const TIPOS = [
  { id: "error", texto: "Error", icono: "bi-bug" },
  { id: "consulta", texto: "Consulta", icono: "bi-question-circle" },
];

const ASUNTOS = {
  error: [
    "La app se cierra o no carga",
    "Error en una pregunta o respuesta",
    "Problema en un simulacro",
    "Problema con los duelos",
    "No se guarda mi progreso",
    "Problema con la compra o suscripción",
    "Otro problema",
  ],
  consulta: [
    "Cómo usar la app",
    "Suscripción y pagos",
    "Mi cuenta y mi progreso",
    "Contenido y cursos",
    "Sugerencia de mejora",
    "Otra consulta",
  ],
};

function validar({ asunto, descripcion, correo }) {
  const errores = {};
  if (!asunto) errores.asunto = "Elige un asunto.";
  if (descripcion.trim().length < 10) errores.descripcion = "Describe con al menos 10 caracteres.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo.trim()))
    errores.correo = "Escribe un correo válido para poder responderte.";
  return errores;
}

// Lista desplegable propia. El foco se queda en el botón y se maneja con teclado.
function Selector({ id, name, value, opciones, vacio, onElegir, ...aria }) {
  const [abierto, setAbierto] = useState(false);
  const [activo, setActivo] = useState(0);

  useEffect(() => {
    if (abierto) document.getElementById(`${id}-${activo}`)?.scrollIntoView({ block: "nearest" });
  }, [abierto, activo, id]);

  function abrir() {
    setActivo(Math.max(0, opciones.indexOf(value)));
    setAbierto(true);
  }

  function elegir(opcion) {
    onElegir(opcion);
    setAbierto(false);
  }

  function tecla(e) {
    if (e.key === "Tab") return setAbierto(false);
    if (e.key === "Escape") {
      if (abierto) {
        e.stopPropagation(); // cierra la lista, no la ventana
        setAbierto(false);
      }
      return;
    }
    if (!["ArrowDown", "ArrowUp", "Home", "End", "Enter", " "].includes(e.key)) return;
    e.preventDefault();
    if (!abierto) return abrir();
    const ultimo = opciones.length - 1;
    if (e.key === "ArrowDown") setActivo((i) => Math.min(i + 1, ultimo));
    else if (e.key === "ArrowUp") setActivo((i) => Math.max(i - 1, 0));
    else if (e.key === "Home") setActivo(0);
    else if (e.key === "End") setActivo(ultimo);
    else elegir(opciones[activo]);
  }

  return (
    <div className="selector">
      <button
        type="button"
        id={id}
        name={name}
        className="selector__boton"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={abierto}
        aria-controls={`${id}-lista`}
        aria-activedescendant={abierto ? `${id}-${activo}` : undefined}
        onClick={() => (abierto ? setAbierto(false) : abrir())}
        onKeyDown={tecla}
        onBlur={() => setAbierto(false)}
        {...aria}
      >
        <span className={value ? undefined : "selector__vacio"}>{value || vacio}</span>
        <i className={`bi ${abierto ? "bi-chevron-up" : "bi-chevron-down"}`} aria-hidden="true"></i>
      </button>
      {abierto && (
        <ul className="selector__lista" id={`${id}-lista`} role="listbox">
          {opciones.map((opcion, i) => (
            <li
              key={opcion}
              id={`${id}-${i}`}
              role="option"
              aria-selected={opcion === value}
              className={i === activo ? "selector__opcion selector__opcion--activa" : "selector__opcion"}
              onMouseDown={(e) => e.preventDefault()}
              onMouseEnter={() => setActivo(i)}
              onClick={() => elegir(opcion)}
            >
              {opcion}
              {opcion === value && <i className="bi bi-check2" aria-hidden="true"></i>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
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
                  onChange={() => {
                    setTipo(t.id);
                    setDatos((d) => ({ ...d, asunto: "" }));
                  }}
                />
                <span>
                  <i className={`bi ${t.icono}`} aria-hidden="true"></i> {t.texto}
                </span>
              </label>
            ))}
          </fieldset>
          <div className="feedback__campo">
            <label htmlFor="fb-asunto">Asunto *</label>
            <Selector
              id="fb-asunto"
              name="asunto"
              value={datos.asunto}
              opciones={ASUNTOS[tipo]}
              vacio="Elige una opción"
              onElegir={(value) => cambiar({ target: { name: "asunto", value } })}
              aria-required="true"
              aria-invalid={!!errores.asunto}
              aria-describedby={errores.asunto ? "fb-asunto-error" : undefined}
            />
            {errores.asunto && (
              <p className="feedback__error" id="fb-asunto-error" role="alert">
                {errores.asunto}
              </p>
            )}
          </div>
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