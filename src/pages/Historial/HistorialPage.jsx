import { useState } from "react";
import AppHeader from "../../components/AppHeader";
import { AREAS_UNMSM } from "../../data/distribucionExamenUNMSM";
import { leerHistorial } from "../../lib/historialSimulacros";
import { BarraApilada, GraficoPuntajes } from "../../components/GraficosProgreso";

const fecha = (ms) =>
  new Date(ms).toLocaleString("es-PE", {
    dateStyle: "long",
    timeStyle: "short",
  });

export default function HistorialPage() {
  const [intentos] = useState(leerHistorial);

  return (
    <>
      <AppHeader section="historial" />
      <main className="historial">
        <h1 className="historial__subtitulo">Historial de simulacros</h1>
        {intentos.length > 0 && (
          <section className="historial__evolucion">
            <h2 className="historial__subtitulo">Evolución de puntajes</h2>
            <GraficoPuntajes simulacros={intentos} />
          </section>
        )}
        {intentos.length === 0 ? (
          <div className="historial__vacio">
            <div className="historial__vacio-emoji">📝</div>
            <p className="historial__vacio-titulo">Aún no tienes simulacros guardados</p>
            <p className="historial__vacio-sub">
              Entrega un simulacro y aparecerá aquí
            </p>
          </div>
        ) : (
          <ul className="historial__lista">
            {intentos.map((i) => (
              <li key={i.id} className="historial__item">
                <div className="historial__cabecera">
                  <div>
                    <p className="historial__area">
                      Área {i.area}: {AREAS_UNMSM[i.area]}
                    </p>
                    <p className="historial__fecha">{fecha(i.fecha)}</p>
                  </div>
                  <p className="historial__puntaje">{i.puntaje.toFixed(2)}</p>
                </div>
                <p className="historial__resumen">
                  {i.correctas} correctas, {i.incorrectas} incorrectas y{" "}
                  {i.blanco} en blanco de {i.total}
                </p>
                <BarraApilada
                  correctas={i.correctas}
                  incorrectas={i.incorrectas}
                  blanco={i.blanco}
                  total={i.total}
                />
                <details>
                  <summary>Ver por curso</summary>
                  <ul className="historial__cursos">
                    {i.cursos.map((c) => (
                      <li key={c.nombre}>
                        <span>{c.nombre}</span>
                        <span>
                          {c.correctas}/{c.total}
                        </span>
                      </li>
                    ))}
                  </ul>
                </details>
              </li>
            ))}
          </ul>
        )}
      </main>
    </>
  );
}
