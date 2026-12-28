import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { DIAS_SEMANA, DIA_LABELS, cursosRecomendados } from "../../lib/horarioProgress";
import {
  MAX_CURSOS_POR_DIA,
  LIMITE_NOMBRE_CURSO,
} from "../../lib/scheduleStorage";
import temario from "../../data/coursesSemanas.json";
import { iconoDeCurso } from "../../components/Buscador";
import { buscarConPuntaje, normalizarTexto } from "../../lib/buscador";

const CURSOS = Object.keys(temario).map((nombre) => ({ nombre }));
const NOMBRE_DIA = {
  lunes: "lunes",
  martes: "martes",
  miercoles: "miércoles",
  jueves: "jueves",
  viernes: "viernes",
  sabado: "sábado",
  domingo: "domingo",
};

const diaDeHoy = () => DIAS_SEMANA[(new Date().getDay() + 6) % 7];
// Solo hoy trae cursos por defecto; los demás días empiezan vacíos.
const porDefecto = (dia) => (dia === diaDeHoy() ? cursosRecomendados(dia) : []);

export default function ScheduleEditor({
  open,
  horarioInicial,
  onGuardar,
  onCerrar,
}) {
  const [horario, setHorario] = useState({});
  const [diaActivo, setDiaActivo] = useState("lunes");

  // Estado para el formulario (Agregar/Editar)
  const [showForm, setShowForm] = useState(false);
  const [editingIdx, setEditingIdx] = useState(null);

  const [nombreCurso, setNombreCurso] = useState("");
  const [porEliminar, setPorEliminar] = useState(null);
  const [sugerenciaActiva, setSugerenciaActiva] = useState(-1);

  const cursosDelDia = horario[diaActivo] || [];
  const [restaurados, setRestaurados] = useState([]);
  const recomendados = porDefecto(diaActivo);
  const esRecomendado =
    cursosDelDia.map((c) => c.subject).join("|") === recomendados.join("|");
  const nombreExcedido = nombreCurso.length > LIMITE_NOMBRE_CURSO;
  const puedeAgregarMas = cursosDelDia.length < MAX_CURSOS_POR_DIA;

  // El header queda visible y la página de fondo no se desplaza.
  useEffect(() => {
    if (!open) return;
    const html = document.documentElement;
    const antes = [html.style.overflow, document.body.style.overflow];
    html.style.overflow = "hidden";
    document.body.style.overflow = "hidden";
    document.body.classList.add("is-editando-horario");
    return () => {
      [html.style.overflow, document.body.style.overflow] = antes;
      document.body.classList.remove("is-editando-horario");
    };
  }, [open]);

  useEffect(() => {
    if (open) {
      setHorario(
        Object.fromEntries(
          Object.entries(horarioInicial || {}).map(([dia, lista]) => [
            dia,
            lista.map((c) => ({ ...c })),
          ])
        )
      );
      setPorEliminar(null);
      setRestaurados([]);
      const configurados = DIAS_SEMANA.filter(
        (d) => horarioInicial[d] && horarioInicial[d].length > 0
      );
      const hoy = diaDeHoy();
      setDiaActivo(configurados.includes(hoy) ? hoy : configurados[0] || "lunes");
      setShowForm(false);
      setEditingIdx(null);
      setNombreCurso("");
      setSugerenciaActiva(-1);
    }
  }, [open, horarioInicial]);

  // ==========================================
  // ATAJOS DE TECLADO GLOBALES
  // ==========================================
  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (e) => {
      // 1. Esc: Cerrar formulario actual o cerrar el modal
      if (e.key === "Escape") {
        e.preventDefault();
        if (porEliminar !== null) {
          setPorEliminar(null);
        } else if (showForm) {
          setShowForm(false);
        } else {
          onCerrar();
        }
        return;
      }

      // 2. Ctrl + S (o Cmd + S): Guardar y salir
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        if (!showForm) guardarHorario();
        return;
      }

      // 3. Alt + N: Nuevo curso (Evita el choque con Ctrl+N del navegador)
      if (e.altKey && e.key.toLowerCase() === "n") {
        e.preventDefault();
        if (!showForm && puedeAgregarMas) {
          abrirFormulario();
        }
        return;
      }

      // 4. Alt + Flechas: Cambiar de día (Pestañas)
      if (e.altKey && (e.key === "ArrowLeft" || e.key === "ArrowRight")) {
        e.preventDefault();
        const currentIndex = DIAS_SEMANA.indexOf(diaActivo);
        if (e.key === "ArrowLeft") {
          const prevIndex = (currentIndex - 1 + DIAS_SEMANA.length) % DIAS_SEMANA.length;
          cambiarDia(DIAS_SEMANA[prevIndex]);
        } else {
          const nextIndex = (currentIndex + 1) % DIAS_SEMANA.length;
          cambiarDia(DIAS_SEMANA[nextIndex]);
        }
        return;
      }

    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [
    open,
    showForm,
    horario,
    diaActivo,
    puedeAgregarMas,
    porEliminar,
    restaurados,
    onGuardar,
    onCerrar,
  ]);
  // ==========================================

  if (!open) return null;

  const sugerencias = nombreCurso.trim()
    ? buscarConPuntaje(CURSOS, nombreCurso, (c) => c.nombre).slice(0, 6)
    : [];
  const coincideExacto = CURSOS.some(
    (c) => normalizarTexto(c.nombre) === normalizarTexto(nombreCurso)
  );

  const repetido = cursosDelDia.some(
    (c, i) =>
      i !== editingIdx &&
      normalizarTexto(c.subject) === normalizarTexto(nombreCurso)
  );

  function cambiarDia(dia) {
    setDiaActivo(dia);
    setShowForm(false);
    setPorEliminar(null);
  }

  function guardarHorario() {
    // Un día restaurado vuelve a seguir el plan, salvo que se haya editado después.
    const sinCambiosPropios = restaurados.filter(
      (d) =>
        (horario[d] || []).map((c) => c.subject).join("|") ===
        porDefecto(d).join("|")
    );
    onGuardar(horario, sinCambiosPropios);
    onCerrar();
  }

  function eliminarCurso(idx) {
    setPorEliminar(null);
    setHorario((prev) => {
      const lista = [...(prev[diaActivo] || [])];
      lista.splice(idx, 1);
      return { ...prev, [diaActivo]: lista };
    });
  }

  function restaurarDia() {
    setPorEliminar(null);
    setHorario((prev) => ({
      ...prev,
      [diaActivo]: recomendados.map((subject) => ({ subject, pomodoros: 1 })),
    }));
    setRestaurados((prev) => [...new Set([...prev, diaActivo])]);
  }

  function abrirFormulario(idx = null) {
    if (idx !== null) {
      setEditingIdx(idx);
      setNombreCurso(cursosDelDia[idx].subject);
    } else {
      setEditingIdx(null);
      setNombreCurso("");
    }
    setPorEliminar(null);
    setSugerenciaActiva(-1);
    setShowForm(true);
  }

  function guardarCursoFormulario() {
    const limpio = nombreCurso.trim();
    const cursoReal = CURSOS.find(
      (c) => normalizarTexto(c.nombre) === normalizarTexto(limpio)
    );
    if (!cursoReal || nombreExcedido || repetido) return;

    setHorario((prev) => {
      const listaActual = [...(prev[diaActivo] || [])];

      if (editingIdx !== null) {
        listaActual[editingIdx] = {
          ...listaActual[editingIdx],
          subject: cursoReal.nombre,
        };
      } else {
        if (!puedeAgregarMas) return prev;
        listaActual.push({ subject: cursoReal.nombre, pomodoros: 1 });
      }

      return { ...prev, [diaActivo]: listaActual };
    });

    setShowForm(false);
  }

  function handleInputKeyDown(e) {
    if (sugerencias.length === 0) {
      if (e.key === "Enter" && coincideExacto && !nombreExcedido) {
        e.preventDefault();
        guardarCursoFormulario();
      }
      return;
    }

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setSugerenciaActiva((prev) => (prev < sugerencias.length - 1 ? prev + 1 : prev));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setSugerenciaActiva((prev) => (prev > 0 ? prev - 1 : 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (sugerenciaActiva >= 0 && sugerenciaActiva < sugerencias.length) {
        setNombreCurso(sugerencias[sugerenciaActiva].nombre);
        setSugerenciaActiva(-1);
      } else if (coincideExacto && !nombreExcedido) {
        guardarCursoFormulario();
      }
    }
  }

  return createPortal(
    <div className="editor-overlay">
      <div className="editor-card" role="region" aria-labelledby="editor-titulo">
        <div className="editor-header">
          <button
            className="editor-cerrar"
            onClick={onCerrar}
            title="Volver (Esc)"
            aria-label="Volver sin guardar"
          >
            <i className="fa-solid fa-arrow-left" />
          </button>
          <h2 className="editor-titulo" id="editor-titulo">Editar horario</h2>
        </div>

        <div className="editor-tabs">
          {DIAS_SEMANA.map((dia) => (
            <button
              key={dia}
              className={`editor-tab-btn ${diaActivo === dia ? "is-active" : ""}`}
              onClick={() => cambiarDia(dia)}
              title={`Ver ${NOMBRE_DIA[dia]} (Alt + ← / →)`}
            >
              {DIA_LABELS[dia]}
            </button>
          ))}
        </div>

        <div className="editor-body">
          {showForm && (
            <h3 className="editor-seccion-titulo">
              {`${editingIdx !== null ? "Editar" : "Agregar"} curso del ${NOMBRE_DIA[diaActivo]}`}
            </h3>
          )}

          {/* VISTA 1: Lista de Cursos */}
          {!showForm && (
            <>
              {cursosDelDia.length === 0 ? (
                <p className="editor-texto-vacio">
                  Día libre. Usa «Agregar» para sumar un curso.
                </p>
              ) : (
                <div className="editor-lista">
                  {cursosDelDia.map((c, i) => (
                    <div
                      key={i}
                      className={`editor-item ${porEliminar === i ? "is-confirmando" : ""}`}
                    >
                      {porEliminar === i ? (
                        <>
                          <span className="editor-item-nombre">
                            ¿Eliminar {c.subject}?
                          </span>
                          <div className="editor-confirmar">
                            <button autoFocus onClick={() => setPorEliminar(null)}>
                              No
                            </button>
                            <button className="is-danger" onClick={() => eliminarCurso(i)}>
                              Eliminar
                            </button>
                          </div>
                        </>
                      ) : (
                        <>
                          <span className="editor-item-inicial" aria-hidden="true">
                            <i className={iconoDeCurso(c.subject)} />
                          </span>
                          <div className="editor-item-info">
                            <span className="editor-item-nombre">{c.subject}</span>
                          </div>
                          <div className="editor-acciones-item">
                            <button
                              className="editor-icon-btn"
                              onClick={() => abrirFormulario(i)}
                              title="Editar curso"
                              aria-label={`Editar ${c.subject}`}
                            >
                              <i className="fa-solid fa-pen" />
                            </button>
                            <button
                              className="editor-icon-btn is-danger"
                              onClick={() => setPorEliminar(i)}
                              title="Eliminar curso"
                              aria-label={`Eliminar ${c.subject}`}
                            >
                              <i className="fa-solid fa-trash-can" />
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </>
          )}

          {!showForm && (diaActivo === diaDeHoy() || !esRecomendado) && (
            <button
              className="editor-restaurar"
              onClick={restaurarDia}
              disabled={esRecomendado}
            >
              <i className="fa-solid fa-rotate-left" />
              {esRecomendado
                ? "Ya tienes los cursos recomendados"
                : diaActivo === diaDeHoy()
                  ? "Volver a los cursos recomendados"
                  : "Quitar los cursos de este día"}
            </button>
          )}

          {/* VISTA 2: Formulario de Agregar / Editar */}
          {showForm && (
            <div className="editor-add-box">
              <div className="editor-input-wrap">
                <input autoComplete="off"
                  autoFocus
                  value={nombreCurso}
                  onChange={(e) => {
                    setNombreCurso(e.target.value);
                    setSugerenciaActiva(-1);
                  }}
                  onKeyDown={handleInputKeyDown}
                  placeholder="Escribe el nombre..."
                  className={`editor-input ${nombreExcedido ? "is-error" : ""}`}
                />
              <div className="editor-feedback-container">
                {nombreCurso.trim() && sugerencias.length === 0 && !coincideExacto ? (
                  <p className="editor-error-msg">
                    Curso no encontrado
                  </p>
                ) : repetido ? (
                  <p className="editor-error-msg">Ese curso ya está en este día</p>
                ) : (
                  <span />
                )}
                <p className={`editor-char-count ${nombreExcedido ? "is-error" : ""}`}>
                  {nombreCurso.length}/{LIMITE_NOMBRE_CURSO}
                </p>
              </div>

                {sugerencias.length > 0 && !coincideExacto && (
                  <div className="editor-sugerencias">
                    {sugerencias.map((c, index) => (
                      <button
                        key={c.nombre}
                        className={`editor-sugerencia-item ${sugerenciaActiva === index ? "is-active" : ""}`}
                        onClick={() => {
                          setNombreCurso(c.nombre);
                          setSugerenciaActiva(-1);
                        }}
                      >
                        {c.nombre}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="editor-form-acciones">
                <button
                  className="editor-btn-add is-primary btn-primary"
                  disabled={!coincideExacto || nombreExcedido || repetido}
                  onClick={guardarCursoFormulario}
                  title="Guardar curso (Enter)"
                >
                  Guardar curso
                </button>
                <button
                  className="editor-btn-add editor-btn-outline"
                  onClick={() => setShowForm(false)}
                  title="Cancelar edición (Esc)"
                >
                  Cancelar
                </button>
              </div>
            </div>
          )}
        </div>

        {/* FOOTER PRINCIPAL: Iconos de Agregar y Guardar */}
        {!showForm && (
          <div className="editor-footer">
            <button
              className="editor-btn-outline icon-only-btn"
              onClick={() => abrirFormulario()}
              disabled={!puedeAgregarMas}
              title={!puedeAgregarMas ? `Límite de ${MAX_CURSOS_POR_DIA} cursos alcanzado` : "Agregar curso (Alt + N)"}
              aria-label="Agregar curso"
            >
              <i className="fa-solid fa-plus" />Agregar
            </button>
            <button
              className="editor-btn-outline icon-only-btn"
              onClick={onCerrar}
              title="Cancelar (Esc)"
            >
              Cancelar
            </button>
            <button
              className="editor-btn-save btn-primary icon-only-btn"
              onClick={guardarHorario}
              title="Guardar Todo (Ctrl + S)"
              aria-label="Guardar horario"
            >
              <i className="fa-solid fa-floppy-disk" /> 
              Guardar horario
            </button>
          </div>
        )}
      </div>
    </div>,
    document.body
  );
}