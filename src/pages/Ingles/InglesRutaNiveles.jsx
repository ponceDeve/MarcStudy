import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { calcularEstado } from "../../lib/inglesEstadoNivel";
import MapaNiveles, { repartirEnBloques, useAngosto } from "../MiEstudio/MapaNiveles";

// Usa la misma pantalla que los mapas de temas (fondo verde a pantalla completa,
// flecha para salir y el mapa con árboles), sin copiar su código.
// Los niveles de inglés siempre están abiertos, así que no hay candados.
// MapaNiveles solo tiene posiciones para 12 niveles en pantalla ancha y 8 en
// pantalla angosta, así que los niveles se muestran por páginas con las flechas
// que ya trae el mapa.

/**
 * Props:
 *  - niveles:        [{ id, nombre, total, hechas }]  (opcional)
 *  - alSeleccionar:  (nivel, estado) => void          (opcional)
 */
export default function RutaNiveles({ niveles = [], alSeleccionar }) {
  const navigate = useNavigate();
  const angosto = useAngosto();
  const porPagina = angosto ? 8 : 12;
  const bloques = repartirEnBloques(niveles.length, porPagina);
  const totalEtapas = bloques.length;

  const [etapa, setEtapa] = useState(0);
  const [indiceSeleccionado, setIndiceSeleccionado] = useState(null);

  const etapaActual = Math.min(etapa, totalEtapas - 1);
  const { inicio, fin } = bloques[etapaActual];
  const pagina = niveles.slice(inicio, fin).map((nivel, k) => {
    const indice = inicio + k; // índice global, para numerar y calcular el estado
    const estado = calcularEstado(niveles, indice);
    return {
      item: { ...nivel, tema: nivel.nombre },
      index: indice,
      actual: false,
      bloqueado: false,
      // MapaNiveles pinta "completado" cuando hay estrellas; aquí solo marcamos
      // los niveles terminados (sin mostrar las estrellas).
      estrellas: estado === "completado" ? 3 : 0,
    };
  });

  return (
    <div className="levels-modal levels-modal--mapa">
      <div className="levels-modal__inner">
        <button
          type="button"
          className="levels-modal__cerrar"
          aria-label="Volver"
          title="Volver"
          onClick={() => navigate("/")}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M15 18l-6-6 6-6" />
          </svg>
        </button>
        <MapaNiveles
          niveles={pagina}
          seleccionado={indiceSeleccionado}
          etapa={etapaActual}
          totalEtapas={totalEtapas}
          onEtapa={(nueva) => {
            setEtapa(nueva);
            setIndiceSeleccionado(null);
          }}
          mostrarEstrellas={false}
          onNivel={(n) => {
            setIndiceSeleccionado(n.index);
            alSeleccionar?.(n.item, calcularEstado(niveles, n.index));
          }}
          onCerrar={() => setIndiceSeleccionado(null)}
        />
      </div>
    </div>
  );
}