import { useEffect, useState } from "react";
import Modal from "../../components/Modal";
import { ICONO_CURSO } from "../../components/Buscador";
import SelectorBusqueda from "../../components/SelectorBusqueda";
import { AREAS_UNMSM } from "../../data/distribucionExamenUNMSM";
import {
  contarSimulacro,
  repartirRelleno,
  CLAVE_RELLENO,
} from "../../lib/simulacroExamen";

const META = 100;

export default function SeleccionAreaModal({ open, onClose, onConfirmar }) {
  const [area, setArea] = useState(null);
  const [cursos, setCursos] = useState(null);
  const [elegidos, setElegidos] = useState([]);

  useEffect(() => {
    // Con el modal cerrado no se descargan los temas.
    if (!open || !area) return;
    let cancelado = false;
    setCursos(null);
    setElegidos([]);
    contarSimulacro(area).then((lista) => {
      if (!cancelado) setCursos(lista);
    });
    return () => {
      cancelado = true;
    };
  }, [open, area]);

  const lista = cursos || [];
  const total = lista.reduce((suma, c) => suma + c.cantidad, 0);
  const faltan = Math.max(0, META - total);
  const reparto = repartirRelleno(lista, elegidos, faltan);
  const agregadas = Object.values(reparto).reduce((s, n) => s + n, 0);
  const final = total + agregadas;
  const pendientes = Math.max(0, META - final);
  const conExtras = lista.filter((c) => c.codigo !== "RMV" && c.extras > 0);

  function alternar(codigo) {
    setElegidos((antes) =>
      antes.includes(codigo)
        ? antes.filter((c) => c !== codigo)
        : [...antes, codigo]
    );
  }

  function confirmar() {
    localStorage.setItem(CLAVE_RELLENO, JSON.stringify(elegidos));
    onConfirmar(area);
    setArea(null);
    setCursos(null);
    setElegidos([]);
  }

  let ayuda = area ? "Cargando cursos…" : "Elige un área para ver sus cursos.";
  if (cursos) {
    if (!faltan) ayuda = `Ya tienes las ${META} preguntas.`;
    else if (!elegidos.length)
      ayuda = `Es opcional. Marca cursos o continúa con ${total} preguntas.`;
    else ayuda = `Se suman ${agregadas} preguntas de los cursos marcados.`;
  }

  return (
    <Modal open={open} onClose={onClose} sinCerrar>
      <div className="seleccion-area">
        <div className="seleccion-area__cuerpo">
          <aside className="seleccion-area__panel">
            <h2 className="seleccion-area__nombre">{area ? AREAS_UNMSM[area] : "Escoger área"}</h2>
            <div className="seleccion-area__areas" role="group" aria-label="Área">
              {Object.keys(AREAS_UNMSM).map((codigo) => (
                <button
                  key={codigo}
                  type="button"
                  aria-pressed={area === codigo}
                  title={AREAS_UNMSM[codigo]}
                  onClick={() => {
                    if (codigo === area) return;
                    setCursos(null);
                    setElegidos([]);
                    setArea(codigo);
                  }}
                >
                  {codigo}
                </button>
              ))}
            </div>

            <p className="seleccion-area__total">
              <strong>{cursos ? final : "–"}</strong> / {META}
            </p>
            <div
              className="seleccion-area__barra"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={META}
              aria-valuenow={final}
            >
              <span style={{ width: `${Math.min(100, (final / META) * 100)}%` }} />
            </div>
            {cursos && (
              <p className="seleccion-area__faltan">
                {pendientes ? `Te faltan ${pendientes}` : "Completo"}
              </p>
            )}

            <div className="seleccion-area__extra">
              <h3>¿Quieres llegar a {META}?</h3>
              <p aria-live="polite">{ayuda}</p>
              {faltan > 0 && cursos && (
                <>
                  <SelectorBusqueda
                    opciones={conExtras
                      .filter((c) => !elegidos.includes(c.codigo))
                      .map((c) => ({
                        clave: c.codigo,
                        valor: c.codigo,
                        nombre: c.nombre,
                        icono: `bi ${ICONO_CURSO[c.codigo] || "bi-journal-bookmark"}`,
                      }))}
                    onSeleccionar={alternar}
                    sinSeleccion="Añadir un curso"
                  />
                  <ul className="seleccion-area__elegidos">
                    {conExtras
                      .filter((c) => elegidos.includes(c.codigo))
                      .map((c) => (
                        <li key={c.codigo}>
                          <span>{c.nombre}</span>
                          <strong>+{reparto[c.codigo] || 0}</strong>
                          <button
                            type="button"
                            onClick={() => alternar(c.codigo)}
                            aria-label={`Quitar ${c.nombre}`}
                          >
                            <i className="bi bi-x-lg" aria-hidden="true" />
                          </button>
                        </li>
                      ))}
                  </ul>
                </>
              )}
            </div>
          </aside>

          <section className="seleccion-area__cursos">
            <h3>Cursos del área</h3>
            {!cursos && <p>{ayuda}</p>}
            <ul className="seleccion-area__tarjetas">
              {lista.map((c) => (
                <li key={c.codigo}>
                  <span>{c.nombre}</span>
                  <strong>{c.cantidad + (reparto[c.codigo] || 0)}</strong>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <footer className="seleccion-area__actions">
          <span>
            {elegidos.length
              ? `${elegidos.length} ${elegidos.length === 1 ? "curso marcado" : "cursos marcados"}`
              : "Ningún curso marcado"}
          </span>
          <button type="button" className="seleccion-area__cancelar" onClick={onClose}>
            Cancelar
          </button>
          <button
            type="button"
            className="seleccion-area__ir"
            disabled={!cursos}
            onClick={confirmar}
          >
            {cursos ? `Ir con ${final} preguntas` : area ? "Cargando…" : "Elige un área"}
          </button>
        </footer>
      </div>
    </Modal>
  );
}