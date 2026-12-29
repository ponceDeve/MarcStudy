import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import BuhoGuia from "./BuhoGuia";
import { TUTORIALES } from "../data/tutoriales";

const MARGEN_FOCO = 6;
const DURACION_SEGUIMIENTO = 900;
const PAUSA_ENTRE_PASOS = 1500;

const urlAudio = (nombre) => `${import.meta.env.BASE_URL}sonidos/tutorial/${nombre}.mp3`;

// Primer elemento del selector que existe, tiene tamaño y está dentro del
// ancho de la pantalla (así se ignoran los clones fuera de vista de los carruseles).
function buscarObjetivo(selector) {
  if (!selector) return null;
  for (const el of document.querySelectorAll(selector)) {
    // Las copias del carrusel pueden caer dentro de una pantalla ancha.
    if (el.closest('.welcome-section__slide[aria-hidden="true"]')) continue;
    const r = el.getBoundingClientRect();
    if (r.width > 0 && r.height > 0 && r.left >= -1 && r.right <= window.innerWidth + 1) {
      return el;
    }
  }
  return null;
}

export default function TutorialModal({ id, onCerrar }) {
  const tutorial = TUTORIALES[id];
  // Se calcula al abrir: los pasos cuyo elemento no está en pantalla se saltan.
  const pasos = useMemo(
    () =>
      tutorial ? tutorial.pasos.filter((p) => !p.destino || buscarObjetivo(p.destino)) : [],
    [tutorial]
  );
  const [indice, setIndice] = useState(0);
  const focoRef = useRef(null);
  const panelRef = useRef(null);
  const siguienteRef = useRef(null);
  const audioRef = useRef(null);
  const [conAudio, setConAudio] = useState(false);
  const [reproduciendo, setReproduciendo] = useState(false);
  // El primer paso no suena hasta que la persona toca Empezar.
  const [iniciado, setIniciado] = useState(false);

  const paso = pasos[indice];
  const esPrimero = indice === 0;
  const esUltimo = indice === pasos.length - 1;
  const esEmpezar = esPrimero && !iniciado;

  // Mientras el tutorial está abierto, la página no se puede desplazar con
  // rueda, dedo ni barra, para que el resaltado no pierda su posición.
  // El tutorial igual puede mover la página por su cuenta al mostrar un paso.
  useEffect(() => {
    const html = document.documentElement;
    const body = document.body;
    const overflowHtml = html.style.overflow;
    const overflowBody = body.style.overflow;
    html.style.overflow = "hidden";
    body.style.overflow = "hidden";
    const impedir = (e) => e.preventDefault();
    document.addEventListener("wheel", impedir, { passive: false });
    document.addEventListener("touchmove", impedir, { passive: false });
    return () => {
      html.style.overflow = overflowHtml;
      body.style.overflow = overflowBody;
      document.removeEventListener("wheel", impedir);
      document.removeEventListener("touchmove", impedir);
    };
  }, []);

  useEffect(() => {
    const onTecla = (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        onCerrar();
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        e.stopPropagation();
        if (esUltimo) onCerrar();
        else setIndice((i) => i + 1);
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        e.stopPropagation();
        setIndice((i) => Math.max(0, i - 1));
      }
    };
    window.addEventListener("keydown", onTecla, true);
    return () => window.removeEventListener("keydown", onTecla, true);
  }, [esUltimo, onCerrar]);

  // Lleva la página al elemento del paso y mantiene el resaltado sobre él,
  // también si hay scroll o cambia el tamaño de la pantalla.
  useLayoutEffect(() => {
    const foco = focoRef.current;
    const panel = panelRef.current;
    if (!foco || !panel || !paso) return undefined;

    const medir = () => {
      const el = buscarObjetivo(paso.destino);
      if (!el) {
        foco.classList.add("tutorial__foco--sin");
        panel.classList.remove("tutorial__panel--arriba");
        return;
      }
      const r = el.getBoundingClientRect();
      foco.classList.remove("tutorial__foco--sin");
      foco.style.setProperty("--tut-x", `${r.left - MARGEN_FOCO}px`);
      foco.style.setProperty("--tut-y", `${r.top - MARGEN_FOCO}px`);
      foco.style.setProperty("--tut-w", `${r.width + MARGEN_FOCO * 2}px`);
      foco.style.setProperty("--tut-h", `${r.height + MARGEN_FOCO * 2}px`);
      // Busca un lugar para el panel que no tape el elemento: abajo o arriba,
      // y si ninguno sirve, a un costado (en pantallas no angostas).
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const m = 12;
      const alto = panel.offsetHeight;
      const ancho = panel.offsetWidth;
      const anchoLado = Math.min(576, vw * 0.45);
      const altoLado = alto;
      const cajas = {
        abajo: { left: (vw - ancho) / 2, right: (vw + ancho) / 2, top: vh - alto - m, bottom: vh - m },
        arriba: { left: (vw - ancho) / 2, right: (vw + ancho) / 2, top: m, bottom: m + alto },
        izquierda: { left: m, right: m + anchoLado, top: (vh - altoLado) / 2, bottom: (vh + altoLado) / 2 },
        derecha: { left: vw - m - anchoLado, right: vw - m, top: (vh - altoLado) / 2, bottom: (vh + altoLado) / 2 },
      };
      const choca = (c) =>
        !(c.right < r.left || c.left > r.right || c.bottom < r.top || c.top > r.bottom);
      const abajoPrimero = r.top + r.height / 2 > vh / 2;
      const orden = abajoPrimero ? ["abajo", "arriba"] : ["arriba", "abajo"];
      const lado = r.left + r.width / 2 > vw / 2 ? "izquierda" : "derecha";
      const otroLado = lado === "izquierda" ? "derecha" : "izquierda";
      if (vw >= 600) orden.push(lado, otroLado);
      const elegido = orden.find((k) => !choca(cajas[k])) || orden[0];
      panel.classList.toggle("tutorial__panel--arriba", elegido === "arriba");
      panel.classList.toggle("tutorial__panel--izquierda", elegido === "izquierda");
      panel.classList.toggle("tutorial__panel--derecha", elegido === "derecha");
    };

    const objetivo = buscarObjetivo(paso.destino);
    if (objetivo) {
      // La barra del simulacro (.examen-page__topbar) también es fija arriba, igual que el header.
      if (objetivo.closest(".topbar-wrapper, .examen-page__topbar")) {
        window.scrollTo({ top: 0, behavior: "smooth" });
      } else {
        objetivo.scrollIntoView({ block: "center", behavior: "smooth" });
      }
    }

    let cancelado = false;
    let raf = 0;
    const inicio = performance.now();
    const seguir = (t) => {
      medir();
      if (!cancelado && t - inicio < DURACION_SEGUIMIENTO) raf = requestAnimationFrame(seguir);
    };
    raf = requestAnimationFrame(seguir);
    window.addEventListener("scroll", medir, true);
    window.addEventListener("resize", medir);
    return () => {
      cancelado = true;
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", medir, true);
      window.removeEventListener("resize", medir);
    };
  }, [paso]);

  useEffect(() => {
    siguienteRef.current?.focus({ preventScroll: true });
  }, [indice]);

  // Un solo <audio> para todo el tutorial (así el celular lo deja seguir sonando entre pasos).
  // Cada paso carga su mp3, lo reproduce y, al terminar, pasa solo al siguiente.
  useEffect(() => {
    setConAudio(false);
    setReproduciendo(false);
    if (!paso?.audio) return undefined;
    if (esEmpezar) return undefined;
    // El botón ▶ se ve aunque el navegador bloquee la reproducción automática.
    setConAudio(true);
    if (!audioRef.current) audioRef.current = new Audio();
    const audio = audioRef.current;
    const ctrl = new AbortController();
    const opciones = { signal: ctrl.signal };
    let espera = 0;
    audio.addEventListener("playing", () => { setConAudio(true); setReproduciendo(true); }, opciones);
    audio.addEventListener("pause", () => setReproduciendo(false), opciones);
    audio.addEventListener("error", () => { setConAudio(false); setReproduciendo(false); }, opciones);
    audio.addEventListener(
      "ended",
      () => {
        setReproduciendo(false);
        espera = window.setTimeout(
          () => setIndice((i) => Math.min(i + 1, pasos.length - 1)),
          PAUSA_ENTRE_PASOS
        );
      },
      opciones
    );
    audio.src = urlAudio(paso.audio);
    audio.play().catch(() => {});
    return () => {
      ctrl.abort();
      window.clearTimeout(espera);
      audio.pause();
    };
  }, [paso, pasos.length, esEmpezar]);

  useEffect(
    () => () => {
      audioRef.current?.pause();
    },
    []
  );

  const alternarAudio = () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (audio.paused) audio.play().catch(() => {});
    else audio.pause();
  };

  if (!paso) return null;

  return createPortal(
    <div
      className="tutorial"
      role="dialog"
      aria-modal="true"
      aria-label={`Tutorial: ${tutorial.titulo}`}
    >
      <div className="tutorial__fondo" />
      <div className="tutorial__foco tutorial__foco--sin" ref={focoRef} />
      <div className="tutorial__panel" ref={panelRef}>
        <BuhoGuia
          pose={paso.pose}
          hablando={conAudio ? reproduciendo : undefined}
          className="tutorial__buho"
        />
        <div className="tutorial__globo">
          <button
            type="button"
            className="tutorial__cerrar"
            onClick={onCerrar}
            aria-label="Cerrar tutorial"
          >
            <i className="bi bi-x-lg" />
          </button>
          <p className="tutorial__texto" aria-live="polite">
            {paso.texto}
          </p>
          <div className="tutorial__pie">
            <div className="tutorial__puntos" aria-hidden="true">
              {pasos.map((p, i) => (
                <span
                  key={p.texto}
                  className={`tutorial__punto${i === indice ? " tutorial__punto--activo" : ""}`}
                />
              ))}
            </div>
            <div className="tutorial__acciones">
              {conAudio && (
                <button
                  type="button"
                  className="tutorial__btn tutorial__btn--suave tutorial__btn--icono"
                  onClick={alternarAudio}
                  aria-label={reproduciendo ? "Pausar" : "Reproducir"}
                >
                  <i className={`bi ${reproduciendo ? "bi-pause-fill" : "bi-play-fill"}`} />
                </button>
              )}
              {!esPrimero && (
                <button
                  type="button"
                  className="tutorial__btn tutorial__btn--suave"
                  onClick={() => setIndice((i) => Math.max(0, i - 1))}
                >
                  <span className="tutorial__txt-largo">Anterior</span>
                  <span className="tutorial__txt-corto">Ant.</span>
                </button>
              )}
              <button
                type="button"
                ref={siguienteRef}
                className="tutorial__btn tutorial__btn--primario"
                onClick={() => {
                  if (esEmpezar) {
                    // El primer audio se lanza dentro del clic: así el navegador
                    // (sobre todo en iPhone) deja sonar este y los siguientes.
                    if (paso.audio) {
                      if (!audioRef.current) audioRef.current = new Audio();
                      audioRef.current.src = urlAudio(paso.audio);
                      audioRef.current.play().catch(() => {});
                    }
                    setIniciado(true);
                  }
                  else if (esUltimo) onCerrar();
                  else setIndice((i) => i + 1);
                }}
              >
                {esEmpezar ? (
                  "Empezar"
                ) : esUltimo ? (
                  "Terminar"
                ) : (
                  <>
                    <span className="tutorial__txt-largo">Siguiente</span>
                    <span className="tutorial__txt-corto">Sig.</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}