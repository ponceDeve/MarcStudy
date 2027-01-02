import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

const ZOOM_MIN = 1;
const ZOOM_MAX = 4;

// Gráfico opcional de una pregunta: acepta URL (https://...) o ruta dentro de public/.
// Se muestra en miniatura; al tocarlo se abre en una caja cerrada donde se puede
// acercar (botones, pellizco o rueda) y arrastrar. Estilos en styles/_imagen-pregunta.scss.
export default function ImagenPregunta({ src }) {
  const [ampliada, setAmpliada] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const [arrastrando, setArrastrando] = useState(false);

  const marcoRef = useRef(null);
  const imgRef = useRef(null);
  const punteros = useRef(new Map());
  const arrastre = useRef(null);
  const pinza = useRef(null);
  const seMovio = useRef(false);

  const limitar = (valor, min, max) => Math.min(max, Math.max(min, valor));

  // Limita el desplazamiento al tamaño de la caja (el padre con overflow hidden).
  const limitarPos = (p, z) => {
    const img = imgRef.current;
    const marco = marcoRef.current;
    if (!img || !marco) return p;
    const mx = Math.max(0, (img.offsetWidth * z - marco.offsetWidth) / 2);
    const my = Math.max(0, (img.offsetHeight * z - marco.offsetHeight) / 2);
    return { x: limitar(p.x, -mx, mx), y: limitar(p.y, -my, my) };
  };

  const abrir = () => {
    setZoom(1);
    setPos({ x: 0, y: 0 });
    setAmpliada(true);
  };

  const cerrar = () => {
    setAmpliada(false);
    punteros.current.clear();
    arrastre.current = null;
    pinza.current = null;
    setArrastrando(false);
  };

  const cambiarZoom = (nuevo) => {
    const z = limitar(nuevo, ZOOM_MIN, ZOOM_MAX);
    setZoom(z);
    setPos((p) => limitarPos(p, z));
  };

  useEffect(() => {
    if (!ampliada) return;
    const teclas = (e) => {
      if (e.key === "Escape") cerrar();
      if (e.key === "+" || e.key === "=") cambiarZoom(zoom * 1.5);
      if (e.key === "-") cambiarZoom(zoom / 1.5);
    };
    window.addEventListener("keydown", teclas);
    return () => window.removeEventListener("keydown", teclas);
  });

  if (!src) return null;

  const url = /^(https?:)?\/\/|^data:/i.test(src)
    ? src
    : `${import.meta.env.BASE_URL}${String(src).replace(/^\/+/, "")}`;

  const onPointerDown = (e) => {
    if (e.target.closest("button")) return;
    punteros.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    seMovio.current = false;
    const lista = [...punteros.current.values()];
    if (lista.length === 1) {
      arrastre.current = { x: pos.x, y: pos.y, px: e.clientX, py: e.clientY };
      setArrastrando(true);
    } else if (lista.length === 2) {
      const [a, b] = lista;
      pinza.current = { dist: Math.hypot(a.x - b.x, a.y - b.y), zoom };
      arrastre.current = null;
    }
  };

  const onPointerMove = (e) => {
    if (!punteros.current.has(e.pointerId)) return;
    punteros.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const lista = [...punteros.current.values()];

    if (lista.length === 2 && pinza.current) {
      const [a, b] = lista;
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      seMovio.current = true;
      cambiarZoom(pinza.current.zoom * (dist / pinza.current.dist));
    } else if (lista.length === 1 && arrastre.current && zoom > 1) {
      const dx = e.clientX - arrastre.current.px;
      const dy = e.clientY - arrastre.current.py;
      if (Math.abs(dx) + Math.abs(dy) > 4) seMovio.current = true;
      setPos(
        limitarPos({ x: arrastre.current.x + dx, y: arrastre.current.y + dy }, zoom)
      );
    }
  };

  const onPointerUp = (e) => {
    punteros.current.delete(e.pointerId);
    if (punteros.current.size < 2) pinza.current = null;
    if (punteros.current.size === 0) {
      arrastre.current = null;
      setArrastrando(false);
    }
  };

  const claseImg = [
    "imagen-pregunta__img",
    zoom > 1 ? "imagen-pregunta__img--movible" : "",
    arrastrando ? "imagen-pregunta__img--arrastrando" : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <>
      <img
        src={url}
        alt="Gráfico de la pregunta"
        loading="lazy"
        onClick={abrir}
        className="imagen-pregunta__miniatura"
      />

      {ampliada &&
        createPortal(
          <div
            className="imagen-pregunta__overlay"
            role="dialog"
            aria-modal="true"
            onClick={(e) => {
              if (e.target === e.currentTarget && !seMovio.current) cerrar();
            }}
          >
            <div className="imagen-pregunta__barra">
              <div className="imagen-pregunta__zoom-grupo">
                <button
                  type="button"
                  className="imagen-pregunta__control"
                  aria-label="Alejar"
                  onClick={() => cambiarZoom(zoom / 1.5)}
                  disabled={zoom <= ZOOM_MIN}
                >
                  −
                </button>
                <button
                  type="button"
                  className="imagen-pregunta__control"
                  aria-label="Acercar"
                  onClick={() => cambiarZoom(zoom * 1.5)}
                  disabled={zoom >= ZOOM_MAX}
                >
                  +
                </button>
                <span className="imagen-pregunta__porcentaje">
                  {Math.round(zoom * 100)}%
                </span>
              </div>
              <button
                type="button"
                className="imagen-pregunta__control"
                aria-label="Cerrar"
                onClick={cerrar}
              >
                ✕
              </button>
            </div>

            {/* PADRE cerrado (overflow hidden): la imagen crece dentro de esta caja */}
            <div
              ref={marcoRef}
              className="imagen-pregunta__marco"
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerUp}
              onPointerCancel={onPointerUp}
            >
              <img
                ref={imgRef}
                src={url}
                alt="Gráfico de la pregunta ampliado"
                draggable={false}
                className={claseImg}
                style={{
                  transform: `translate(${pos.x}px, ${pos.y}px) scale(${zoom})`,
                }}
              />
            </div>

            <div className="imagen-pregunta__ayuda">
              Arrastra para mover · Pellizca o usa + / − para acercar
            </div>
          </div>,
          document.body
        )}
    </>
  );
}