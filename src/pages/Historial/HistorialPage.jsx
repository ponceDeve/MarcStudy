import { useState } from "react";
import { Link } from "react-router-dom";
import AppHeader from "../../components/AppHeader";
import { AREAS_UNMSM } from "../../data/distribucionExamenUNMSM";
import { leerHistorial } from "../../lib/historialSimulacros";
import { GraficoPuntajes } from "../../components/GraficosProgreso";

// "31 dic 2026 · 19:52"
const fechaCorta = (ms) => {
  const f = new Date(ms);
  const dia = f.toLocaleDateString("es-PE", { day: "numeric", month: "short", year: "numeric" });
  const hora = f.toLocaleTimeString("es-PE", { hour: "2-digit", minute: "2-digit", hour12: false });
  return `${dia.replace(/\./g, "")} · ${hora}`;
};

const sinResponder = (i) => i.puntaje === 0 || (i.total > 0 && i.blanco === i.total);

const textoContador = (n) => {
  if (n === 0) return "Sin simulacros registrados";
  if (n === 1) return "1 simulacro registrado";
  return `${n} simulacros registrados`;
};

// Barra apilada: la anchura de cada tramo llega como variable CSS (--valor).
function BarraSegmentada({ correctas, incorrectas, blanco, total }) {
  const t = total || 1;
  return (
    <div
      className="historial__barra"
      role="img"
      aria-label={`${correctas} correctas, ${incorrectas} incorrectas, ${blanco} en blanco`}
    >
      <span className="historial__tramo historial__tramo--ok" style={{ "--valor": correctas / t }} />
      <span className="historial__tramo historial__tramo--mal" style={{ "--valor": incorrectas / t }} />
      <span className="historial__tramo historial__tramo--blanco" style={{ "--valor": blanco / t }} />
    </div>
  );
}

const FILTROS = [
  { id: "todos", texto: "Todos", cumple: () => true },
  { id: "respuestas", texto: "Con respuestas", cumple: (c) => c.correctas + c.incorrectas > 0 },
  { id: "blanco", texto: "En blanco", cumple: (c) => c.blanco > 0 },
];

// Acordeón "Ver por curso": filtros y cursos en el orden del temario.
function DetalleCursos({ cursos, correctas, total }) {
  const [filtro, setFiltro] = useState("todos");
  const activo = FILTROS.find((f) => f.id === filtro);
  const visibles = cursos.filter(activo.cumple);

  return (
    <details className="historial__detalle">
      <summary className="historial__resumen">
        <span>Ver por curso · {correctas} / {total}</span>
        <svg className="historial__chevron" viewBox="0 0 16 16" aria-hidden="true">
          <path d="M4 6l4 4 4-4" />
        </svg>
      </summary>

      <div className="historial__filtros" role="group" aria-label="Filtrar cursos">
        {FILTROS.map((f) => (
          <button
            key={f.id}
            type="button"
            className="historial__filtro"
            aria-pressed={filtro === f.id}
            onClick={() => setFiltro(f.id)}
          >
            {f.texto}
          </button>
        ))}
      </div>

      {visibles.length > 0 ? (
        <ul className="historial__cursos">
          {visibles.map((c) => {
            const conRespuestas = c.correctas > 0 || c.incorrectas > 0;
            return (
              <li
                key={c.nombre}
                className={`historial__curso${conRespuestas ? " historial__curso--activo" : ""}`}
              >
                <span className="historial__curso-nombre">{c.nombre}</span>
                <span className="historial__curso-ratio">
                  {c.correctas}/{c.total}
                </span>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="historial__filtro-vacio">Ningún curso en esta vista.</p>
      )}
    </details>
  );
}

export default function HistorialPage() {
  const [intentos] = useState(leerHistorial);
  const n = intentos.length;

  return (
    <>
      <AppHeader section="historial" />
      <main className="historial">
        <header className="historial__cabecera">
          <div className="historial__titulo-grupo">
            <h1 className="historial__titulo">Historial de simulacros</h1>
            <p className="historial__contador">{textoContador(n)}</p>
          </div>
          <Link className="historial__cta" to="/?inicio=1">
            Nuevo simulacro
          </Link>
        </header>

        {n === 0 && (
          <div className="historial__vacio">
            <span className="historial__vacio-icono" aria-hidden="true">
              <i className="bi bi-graph-up" />
            </span>
            <p className="historial__vacio-titulo">Todavía no tienes simulacros</p>
            <p className="historial__vacio-sub">
              Cuando completes uno, tus resultados aparecerán aquí
            </p>
          </div>
        )}

        {n === 1 && (
          <div className="historial__placeholder">
            <svg className="historial__grafico" viewBox="0 0 320 120" aria-hidden="true">
              <line x1="24" y1="8" x2="24" y2="104" />
              <line x1="24" y1="104" x2="308" y2="104" />
              <polyline points="24,84 110,64 200,72 300,36" />
            </svg>
            <p className="historial__placeholder-texto">
              Te falta 1 simulacro para graficar tu tendencia
            </p>
          </div>
        )}

        {n >= 2 && (
          <section className="historial__evolucion">
            <GraficoPuntajes simulacros={intentos} />
          </section>
        )}

        {n > 0 && (
          <ul className="historial__lista">
            {intentos.map((i) => (
              <li key={i.id} className="historial__item">
                <div className="historial__item-top">
                  <div className="historial__meta">
                    <p className="historial__area">
                      Área {i.area} · {AREAS_UNMSM[i.area]}
                    </p>
                    <p className="historial__fecha">{fechaCorta(i.fecha)}</p>
                  </div>
                  <div className="historial__puntaje-grupo">
                    {sinResponder(i) && <span className="historial__badge">Sin responder</span>}
                    <strong className="historial__puntaje">{i.puntaje.toFixed(2)}</strong>
                  </div>
                </div>

                <BarraSegmentada
                  correctas={i.correctas}
                  incorrectas={i.incorrectas}
                  blanco={i.blanco}
                  total={i.total}
                />

                <p className="historial__leyenda" title="Correctas · Incorrectas · En blanco">
                  <span className="historial__leyenda-ok">{i.correctas}C</span> ·{" "}
                  <span className="historial__leyenda-mal">{i.incorrectas}I</span> ·{" "}
                  <span>{i.blanco}B</span>
                </p>

                <DetalleCursos
                  cursos={i.cursos}
                  correctas={i.correctas}
                  total={i.total}
                />
              </li>
            ))}
          </ul>
        )}
      </main>
    </>
  );
}