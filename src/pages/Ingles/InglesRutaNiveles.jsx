import React from "react";
import { ETIQUETA, calcularEstado } from "../../lib/inglesEstadoNivel";

// Mismo mapa que el de Mi Estudio (camino en zigzag de 3 columnas, botones
// numerados y candado en los niveles bloqueados), pero sin estrellas.
// Reutiliza las clases level-* de _levels.scss para que ambos se vean igual.
const COLUMNAS = 3;

/**
 * Props:
 *  - niveles:        [{ id, nombre, total, hechas }]  (opcional)
 *  - alSeleccionar:  (nivel, estado) => void          (opcional)
 */
export default function RutaNiveles({ niveles = [], alSeleccionar }) {
  const filas = [];
  for (let i = 0; i < niveles.length; i += COLUMNAS) {
    filas.push(niveles.slice(i, i + COLUMNAS));
  }

  return (
    <div className="levels-map" style={{ "--cols": COLUMNAS }}>
      {filas.map((fila, filaIndex) => (
        <div
          key={filaIndex}
          className={`levels-map__row ${
            filaIndex % 2 === 1 ? "levels-map__row--reverse" : ""
          }`}
        >
          {Array.from({ length: COLUMNAS }).map((_, posicion) => {
            const nivel = fila[posicion];

            if (!nivel) {
              return (
                <div
                  key={`vacio-${filaIndex}-${posicion}`}
                  className="level-cell level-cell--empty"
                  aria-hidden="true"
                >
                  <div className="level-btn">
                    <span className="level-btn__numero">0</span>
                  </div>
                </div>
              );
            }

            const indice = filaIndex * COLUMNAS + posicion;
            const estado = calcularEstado(niveles, indice);
            const bloqueado = estado === "bloqueado";
            const conectaFila = posicion < fila.length - 1;
            const hayFilaSiguiente = niveles.length > (filaIndex + 1) * COLUMNAS;
            const conectaArriba = posicion === COLUMNAS - 1 && hayFilaSiguiente;

            return (
              <div
                key={nivel.id}
                className={`level-cell ${conectaFila ? "level-cell--h" : ""} ${
                  conectaArriba ? "level-cell--v" : ""
                } ${bloqueado ? "level-cell--bloqueado" : ""}`}
              >
                <button
                  type="button"
                  className={`level-btn ${bloqueado ? "is-bloqueado" : ""}`}
                  aria-disabled={bloqueado || undefined}
                  aria-label={`Nivel ${nivel.id}, ${nivel.nombre}, ${ETIQUETA[estado]}`}
                  title={nivel.nombre}
                  onClick={() => alSeleccionar?.(nivel, estado)}
                >
                  <span className="level-btn__numero">{nivel.id}</span>
                  {bloqueado && (
                    <i
                      className="fa-solid fa-lock level-btn__candado"
                      aria-hidden="true"
                    />
                  )}
                </button>
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}
