import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { puntajeDeTexto } from "../../lib/buscador";
import { useArrowKeyList } from "../../hooks/useArrowKeyList";
import TheorySearchBar, { ResaltarCoincidencia } from "./TheorySearchBar";
import { CampoBusqueda, OpcionLista } from "../../components/Buscador";
import MapaNiveles, { repartirEnBloques } from "./MapaNiveles";
import TutorialModal from "../../components/TutorialModal";
import { APP_PAGO } from "../../lib/plataforma";
import { tieneLicencia } from "../../lib/licencia";


const PUNTAJE_FUERTE = 400;

function filtrarTemas(items, query) {
  const puntuados = items
    .map((it) => ({ it, score: puntajeDeTexto(it.item.tema, query) }))
    .filter((r) => r.score > 0);

  const hayFuerte = puntuados.some((r) => r.score >= PUNTAJE_FUERTE);

  return puntuados
    .filter((r) => !hayFuerte || r.score >= PUNTAJE_FUERTE)
    .sort((a, b) => b.score - a.score)
    .map((r) => r.it);
}

/*
  Coloca la burbuja del tema seleccionado para que quede dentro de la pantalla:
  si no cabe arriba, va abajo del botón, y si se sale por un costado, se corre.
*/
function colocarBurbujaNombre(raiz) {
  const el = raiz?.querySelector(".level-cell__nombre");
  if (!el) return;

  const margen = 8;

  el.classList.remove("level-cell__nombre--abajo");
  el.style.setProperty("--nombre-dx", "0px");

  let r = el.getBoundingClientRect();
  if (r.top < margen) {
    el.classList.add("level-cell__nombre--abajo");
    r = el.getBoundingClientRect();
  }

  const vw = window.innerWidth;
  let dx = 0;
  if (r.left < margen) dx = margen - r.left;
  else if (r.right > vw - margen) dx = vw - margen - r.right;

  el.style.setProperty("--nombre-dx", `${dx}px`);
}

export default function TopicsModal({
  open,
  onClose,
  curso,
  temaActual,
  listaTemas = [],
  onSelectTema,
  onCargarPuntos,
  onSelectContenido,
}) {
  const [ayudaAbierta, setAyudaAbierta] = useState(false);
  // 12 niveles por etapa en todas las pantallas (el móvil se desplaza)
  const porEtapa = 12;

  useEffect(() => {
    if (!open) return;
    try {
      if (localStorage.getItem("tutorialMapaVisto")) return;
      localStorage.setItem("tutorialMapaVisto", "1");
    } catch {
      return;
    }
    setAyudaAbierta(true);
  }, [open]);
  const [activeIndex, setActiveIndex] = useState(null);
  const [busqueda, setBusqueda] = useState("");
  const [textoInput, setTextoInput] = useState("");
  const [inputEnfocado, setInputEnfocado] = useState(false);
  const [puntosTema, setPuntosTema] = useState([]);
  const [cargandoPuntos, setCargandoPuntos] = useState(false);
  const [pagina, setPagina] = useState(0);
  const [direccion, setDireccion] = useState(null);
  const [estrellasPorTema, setEstrellasPorTema] = useState({});
  const [modoTeoria, setModoTeoria] = useState(false);
  const [mostrarNombreTema, setMostrarNombreTema] = useState(false);
  const [aviso, setAviso] = useState(null);
  const [botando, setBotando] = useState(false);

  const timeoutBasura = useRef(null);
  const avisoRef = useRef(null);
  const avisoElRef = useRef(null);
  const avisoActivo = aviso !== null;
  const barraTemaRef = useRef(null);
  const modalRef = useRef(null);

  const itemActivo = activeIndex !== null ? listaTemas[activeIndex] : null;
  // El curso de Inglés siempre usa el tutorial de inglés en su mapa.
  const esCursoIngles =
    (curso || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .trim()
      .toLowerCase() === "ingles";

  const hayBusqueda = busqueda.trim() !== "";
  const puedeVolver = hayBusqueda || itemActivo !== null;


  function estrellasDe(item) {
    return estrellasPorTema[`${curso}_${item.tema}`]?.estrellas || 0;
  }

  // Los temas están siempre abiertos: no hay candados en ninguna versión.
  function estaBloqueado() {
    return false;
  }

  useEffect(() => {
    if (!open) {
      setBusqueda("");
      setTextoInput("");
      setActiveIndex(null);
      setInputEnfocado(false);
      setPuntosTema([]);
      setCargandoPuntos(false);
      setPagina(0);
      setDireccion(null);
      setModoTeoria(false);
      setMostrarNombreTema(false);
      return;
    }

    try {
      setEstrellasPorTema(
        JSON.parse(localStorage.getItem("estrellasTemas") || "{}")
      );
    } catch {
      setEstrellasPorTema({});
    }
  }, [open]);

  useLayoutEffect(() => {
    const el = avisoRef.current;
    if (!el || !aviso) return;

    const margen = 8;
    const mitad = el.offsetWidth / 2;
    const minX = margen + mitad;
    const maxX = window.innerWidth - margen - mitad;
    const x = Math.min(Math.max(aviso.x, minX), maxX);

    el.style.left = `${x}px`;
    el.style.setProperty("--cola-x", `${aviso.x - x}px`);
  }, [aviso]);

  useEffect(() => {
    if (!avisoActivo) return undefined;

    const id = setTimeout(() => setAviso(null), 5000);

    return () => clearTimeout(id);
  }, [avisoActivo]);

  useEffect(() => {
    if (!avisoActivo) return undefined;

    const cerrar = () => setAviso(null);
    const modal = modalRef.current;

    modal?.addEventListener("scroll", cerrar, { passive: true });
    window.addEventListener("scroll", cerrar, { passive: true });

    return () => {
      modal?.removeEventListener("scroll", cerrar);
      window.removeEventListener("scroll", cerrar);
    };
  }, [avisoActivo]);

  // Mantiene la burbuja del tema seleccionado dentro de la pantalla.
  useLayoutEffect(() => {
    colocarBurbujaNombre(modalRef.current);
  });

  useEffect(() => {
    if (!open) return undefined;

    const recolocar = () => colocarBurbujaNombre(modalRef.current);
    const modal = modalRef.current;

    modal?.addEventListener("scroll", recolocar, { passive: true });
    window.addEventListener("resize", recolocar);

    return () => {
      modal?.removeEventListener("scroll", recolocar);
      window.removeEventListener("resize", recolocar);
    };
  }, [open]);

  useEffect(() => {
    setPuntosTema([]);
    setModoTeoria(itemActivo !== null);

    if (!open || !itemActivo || !onCargarPuntos) {
      setCargandoPuntos(false);
      return undefined;
    }

    let cancelado = false;
    setCargandoPuntos(true);

    Promise.resolve(onCargarPuntos(itemActivo))
      .then((puntos) => {
        if (!cancelado) {
          setPuntosTema(puntos);
        }
      })
      .catch(() => {
        if (!cancelado) {
          setPuntosTema([]);
        }
      })
      .finally(() => {
        if (!cancelado) {
          setCargandoPuntos(false);
        }
      });

    return () => {
      cancelado = true;
    };
  }, [activeIndex, open, onCargarPuntos]);

  useEffect(() => {
    if (!open) return;

    const idx = listaTemas.findIndex((t) => t.tema === temaActual);

    setPagina(
      idx >= 0
        ? repartirEnBloques(listaTemas.length, porEtapa).findIndex((b) => idx < b.fin)
        : 0
    );
    setDireccion(null);
  }, [open, listaTemas, temaActual, porEtapa]);

  function calcularAviso(elemento, index) {
    const r = elemento?.getBoundingClientRect();
    if (!r) return null;

    const abajo = r.top < 90;

    return {
      index,
      x: r.left + r.width / 2,
      y: abajo ? r.bottom : r.top,
      abajo,
    };
  }

  function mostrarAviso(elemento, index) {
    avisoElRef.current = elemento;
    setAviso(calcularAviso(elemento, index));
  }

  function manejarClickTema(item, index, elemento) {
    if (estaBloqueado(index)) {
      mostrarAviso(elemento, index);
      return;
    }

    if (activeIndex === index) {
      onSelectTema(item);
      onClose();
      setActiveIndex(null);
      return;
    }

    setModoTeoria(true);
    setMostrarNombreTema(true);
    setActiveIndex(index);
  }

  function volverAlMapa() {
    if (itemActivo) {
      setActiveIndex(null);
      setModoTeoria(false);
      setMostrarNombreTema(false);
      setPuntosTema([]);
      setCargandoPuntos(false);
      return;
    }

    if (!hayBusqueda) return;

    setActiveIndex(null);
    setBusqueda("");
    setTextoInput("");
    setPagina(0);
    setDireccion(null);
    setInputEnfocado(false);
    setPuntosTema([]);
    setCargandoPuntos(false);
    setModoTeoria(false);
    setMostrarNombreTema(false);
    barraTemaRef.current?.limpiar?.();
    barraTemaRef.current?.reset?.();
  }

  /* Hace lo mismo que antes (limpiar y volver al mapa) al instante; la
     animación del tacho corre aparte y solo dura lo que tarda en cerrarse. */
  function botarYVolver() {
    if (botando) return;

    volverAlMapa();
    setBotando(true);

    timeoutBasura.current = setTimeout(() => setBotando(false), 700);
  }

  useEffect(() => () => clearTimeout(timeoutBasura.current), []);

  const temasConIndice = listaTemas.map((item, index) => ({
    item,
    index,
  }));

  const temasFiltrados = busqueda.trim()
    ? filtrarTemas(temasConIndice, busqueda)
    : temasConIndice;

  const temasDesplegable = textoInput.trim()
    ? filtrarTemas(temasConIndice, textoInput)
    : temasConIndice;

  const { focusedIdx, handleKeyDown } = useArrowKeyList(
    temasDesplegable,
    ({ item }) => {
      onSelectTema(item);
      onClose();
    }
  );

  function onKeyDownNombres(e) {
    if (e.key === "Escape") {
      e.currentTarget.blur();
      return;
    }

    if (e.key === "Enter" && !textoInput.trim() && focusedIdx < 0) {
      return;
    }

    handleKeyDown(e);
  }

  const bloques = repartirEnBloques(temasFiltrados.length, porEtapa);
  const totalPaginas = bloques.length;

  const paginaActual = Math.min(pagina, totalPaginas - 1);

  const temasPagina = temasFiltrados.slice(
    bloques[paginaActual].inicio,
    bloques[paginaActual].fin
  );

  function irAPagina(nueva) {
    if (nueva === paginaActual || nueva < 0 || nueva >= totalPaginas) {
      return;
    }

    setDireccion(nueva > paginaActual ? "up" : "down");
    setPagina(nueva);
  }

  useEffect(() => {
    if (!open) return undefined;

    const id = requestAnimationFrame(() => {
      const el = modalRef.current;

      if (el) {
        el.scrollTop = 0;
      }
    });

    return () => cancelAnimationFrame(id);
  }, [open, paginaActual]);

  // El mapa se dibuja recién al abrirlo, para no frenar la recarga
  const [mapaVisto, setMapaVisto] = useState(open);
  if (open && !mapaVisto) setMapaVisto(true);

  return (
    <div
      ref={modalRef}
      className={`levels-modal levels-modal--mapa ${open ? "" : "is-closed"}`}
      onClick={() => setActiveIndex(null)}
      aria-hidden={!open}
    >
      {ayudaAbierta && (
        <TutorialModal
          id={
            esCursoIngles
              ? "ingles"
              : itemActivo
                ? "mapaTemasTema"
                : "mapaTemas"
          }
          onCerrar={() => setAyudaAbierta(false)}
        />
      )}
      <div
        className="levels-modal__inner"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="levels-modal__search-row">
          <div
            className={`home-search levels-modal__search ${
              modoTeoria ? "levels-modal__search--teoria" : ""
            }`}
            onClick={(e) => e.stopPropagation()}
          >
            {itemActivo && modoTeoria ? (
              <TheorySearchBar
                key={itemActivo.archivo}
                ref={barraTemaRef}
                flatPuntos={puntosTema}
                placeholder="Buscar dentro de este tema..."
                onSelect={(sel) => {
                  onSelectContenido?.(itemActivo, sel);
                  onClose();
                }}
              />
            ) : (
              <>
                <CampoBusqueda
                  autoComplete="off"
                  name="buscar-tema"
                  value={
                    textoInput
                  }
                  onChange={(e) => {
                    setMostrarNombreTema(false);
                    setTextoInput(e.target.value);
                    setBusqueda(e.target.value);
                    setPagina(0);
                    setDireccion(null);
                  }}
                  onFocus={() => {
                    setInputEnfocado(true);
                    setMostrarNombreTema(false);
                    setTextoInput("");
                  }}
                  onBlur={() =>
                    setTimeout(() => {
                      setInputEnfocado(false);

                      if (itemActivo) {
                        setMostrarNombreTema(true);
                      }
                    }, 150)
                  }
                  onKeyDown={onKeyDownNombres}
                  placeholder={
                    itemActivo
                      ? "Buscar otro tema..."
                      : curso
                        ? `Temas de ${curso}`
                        : "Buscar tema por nombre..."
                  }
                  aria-label="Buscar tema"
                  onLimpiar={() => {
                    setTextoInput("");
                    setBusqueda("");
                    setPagina(0);
                    setDireccion(null);
                  }}
                />

                {inputEnfocado && (
                  <div className="buscador-panel">
                    {temasDesplegable.length === 0 && (
                      <p className="buscador-vacio">
                        Ningún tema coincide con "{textoInput}".
                      </p>
                    )}

                    {temasDesplegable.map(({ item, index }, idx) => (
                      <OpcionLista
                        key={index}
                        numero={index + 1}
                        enfocada={idx === focusedIdx}
                        seleccionada={item.tema === temaActual}
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => {
                          onSelectTema(item);
                          onClose();
                        }}
                      >
                        <ResaltarCoincidencia
                          texto={item.tema}
                          query={textoInput}
                        />
                      </OpcionLista>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>
        </div>

        {mapaVisto && (
          <MapaNiveles
            key={paginaActual}
            className={direccion ? `levels-map--anim-${direccion}` : ""}
            niveles={temasPagina.map(({ item, index }) => ({
              item,
              index,
              actual: item.tema === temaActual,
              bloqueado: estaBloqueado(index),
              estrellas: estrellasDe(item),
            }))}
            seleccionado={activeIndex}
            etapa={paginaActual}
            totalEtapas={totalPaginas}
            onEtapa={irAPagina}
            mostrarEstrellas={APP_PAGO && tieneLicencia()}
            onNivel={(n, el) => manejarClickTema(n.item, n.index, el)}
            onCerrar={() => setActiveIndex(null)}
          />
        )}

        {listaTemas.length === 0 && (
          <p className="levels-modal__empty">
            No hay temas registrados para este curso.
          </p>
        )}

        {aviso && (
          <div
            ref={avisoRef}
            className={`levels-modal__aviso ${
              aviso.abajo ? "levels-modal__aviso--abajo" : ""
            }`}
            role="status"
            style={{ top: aviso.y }}
          >
            (3{" "}
            <i
              className="fa-solid fa-star levels-modal__aviso-estrella"
              aria-hidden="true"
            />
            ) Supera el nivel {aviso.index}
          </div>
        )}

        <div className="levels-modal__acciones">
          <button
            type="button"
            className={`levels-modal__volver ${
              !puedeVolver ? "levels-modal__volver--deshabilitado" : ""
            } ${botando ? "is-botando" : ""}`}
            onClick={botarYVolver}
            disabled={!puedeVolver}
            aria-label="Limpiar y volver al mapa completo"
            title={
              puedeVolver
                ? "Limpiar y volver al mapa completo"
                : "Ya estás en el mapa completo"
            }
          >
            <svg
              className="levels-modal__basura"
              viewBox="0 0 36 40"
              aria-hidden="true"
            >
              <defs>
                <clipPath id="levels-basura-boca">
                  <rect x="0" y="-30" width="36" height="44" />
                </clipPath>
              </defs>
              <path
                className="levels-modal__basura-cuerpo"
                fillRule="evenodd"
                d="M7 14h22l-2 21a3 3 0 0 1-3 3H12a3 3 0 0 1-3-3z M13 19h2v13h-2z M17 19h2v13h-2z M21 19h2v13h-2z"
              />
              <g className="levels-modal__basura-tapa">
                <rect x="14" y="3" width="8" height="4" rx="1.5" />
                <rect x="4" y="7" width="28" height="4.5" rx="2" />
              </g>
              <g clipPath="url(#levels-basura-boca)">
                <rect
                  className="levels-modal__basura-papel"
                  x="13"
                  y="-6"
                  width="10"
                  height="12"
                  rx="2"
                />
              </g>
            </svg>
          </button>

          <button
            type="button"
            className="levels-modal__cerrar"
            onClick={onClose}
            aria-label="Volver"
            title="Volver"
          >
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12H5m7-7-7 7 7 7" /></svg>
          </button>
        </div>
      </div>
    </div>
  );
}