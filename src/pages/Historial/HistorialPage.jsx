import { useState } from "react";
import { Link } from "react-router-dom";
import AppHeader from "../../components/AppHeader";
import { AREAS_UNMSM } from "../../data/distribucionExamenUNMSM";
import { leerHistorial } from "../../lib/historialSimulacros";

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
        <h1 className="historial__titulo">Historial de simulacros</h1>
        {intentos.length === 0 ? (
          <p className="historial__vacio">
            Aún no tienes simulacros guardados. Entrega uno y aparecerá aquí.{" "}
            <Link to="/?inicio=1">Ir a Inicio</Link>
          </p>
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
