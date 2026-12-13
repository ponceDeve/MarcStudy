import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { puntajeDeTexto } from "../../lib/buscador";
import { useArrowKeyList } from "../../hooks/useArrowKeyList";
import TheorySearchBar, { ResaltarCoincidencia } from "./TheorySearchBar";
import TutorialModal from "../../components/TutorialModal";
import { APP_PAGO } from "../../lib/plataforma";
import { tieneLicencia } from "../../lib/licencia";

const NIVELES_POR_PAGINA = 18;
const COLUMNAS = 3;

const MEDICION_INICIAL = { ancho: 0, boton: 34, gap: 14, separacion: 6 };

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
  Mide el contenedor real de la paginación (.levels-nav__pages) y los
  tamaños reales de sus elementos renderizados. Usa offsetWidth en lugar de
  getBoundingClientRect para no verse afectado por transformaciones (:active).
  Si todavía no hay botones en el DOM, usa los valores definidos en el SCSS.
*/
function medirPaginacion(el) {
  const movil = window.matchMedia("(max-width: 639px)").matches;
  const boton = el.querySelector(".levels-nav__btn");
  const gap = el.querySelector(".levels-nav__gap");

  return {
    ancho: el.clientWidth,
    boton: boton?.offsetWidth || (movil ? 32 : 34),
    gap: gap?.offsetWidth || (movil ? 12 : 14),
    separacion: parseFloat(getComputedStyle(el).columnGap) || 0,
  };
}

function mismaMedicion(a, b) {
  return (
    a.ancho === b.ancho &&
    a.boton === b.boton &&
    a.gap === b.gap &&
    a.separacion === b.separacion
  );
}

/* Ventana de `tamano` páginas centrada en `actual`, sin salirse de los límites. */
function ventanaCentrada(total, actual, tamano) {
  const inicio = Math.min(
    Math.max(actual - Math.floor((tamano - 1) / 2), 0),
    total - tamano
  );

  return [inicio, inicio + tamano - 1];
}

/*
  Construye la lista de elementos: primera página, última página, la ventana
  visible y los huecos. Si el hueco solo oculta una página, se muestra esa
  página en lugar de los puntos suspensivos, porque ocupa el mismo lugar.
*/
function construirPaginas(total, desde, hasta) {
  const ultima = total - 1;
  const items = [];

  if (desde > 0) items.push(0);
  if (desde > 1) items.push(desde === 2 ? 1 : "gap-ini");

  for (let i = desde; i <= hasta; i++) {
    items.push(i);
  }

  if (hasta < ultima - 1) {
    items.push(hasta === ultima - 2 ? ultima - 1 : "gap-fin");
  }

  if (hasta < ultima) items.push(ultima);

  return items;
}

/* Ancho real que ocupan los elementos, con sus separaciones. */
function anchoDeItems(items, medidas) {
  let numeros = 0;
  let huecos = 0;

  items.forEach((it) => {
    if (typeof it === "string") huecos++;
    else numeros++;
  });

  return (
    numeros * medidas.boton +
    huecos * medidas.gap +
    (items.length - 1) * medidas.separacion
  );
}

/*
  Devuelve la mayor distribución que cabe en `anchoDisponible`, siempre con
  la página actual visible. Prueba ventanas de mayor a menor tamaño.
*/
function armarPaginacion(total, actual, anchoDisponible, medidas) {
  const minimoItem = Math.min(medidas.boton, medidas.gap);
  const maximo = Math.min(
    total,
    Math.floor(
      (anchoDisponible + medidas.separacion) /
        (minimoItem + medidas.separacion)
    )
  );

  for (let tamano = Math.max(1, maximo); tamano >= 1; tamano--) {
    const [desde, hasta] = ventanaCentrada(total, actual, tamano);
    const items = construirPaginas(total, desde, hasta);

    if (anchoDeItems(items, medidas) <= anchoDisponible) {
      return items;
    }
  }

  return construirPaginas(total, actual, actual);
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
  const [activeIndex, setActiveIndex] = useState(null);
  const [busqueda, setBusqueda] = useState("");
  const [textoInput, setTextoInput] = useState("");
  const [inputEnfocado, setInputEnfocado] = useState(false);
  const [puntosTema, setPuntosTema] = useState([]);
  const [cargandoPuntos, setCargandoPuntos] = useState(false);
  const [pagina, setPagina] = useState(0);
  const [direccion, setDireccion] = useState(null);
  const [estrellasPorTema, setEstrellasPorTema] = useState({});
  const [medicion, setMedicion] = useState(MEDICION_INICIAL);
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
  const navPagesRef = useRef(null);
  const puntoInicioToque = useRef(null);

  const UMBRAL_ARRASTRE = 10;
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

  // La primera vez que se selecciona un tema, se abre sola la ayuda de ese
  // estado, porque ahí aparecen opciones que no se ven en el mapa normal.
  useEffect(() => {
    if (!open || !itemActivo) return;

    try {
      if (localStorage.getItem("mapaTemas_ayudaTemaVista")) return;
      localStorage.setItem("mapaTemas_ayudaTemaVista", "1");
    } catch {
      return;
    }

    setAyudaAbierta(true);
  }, [activeIndex, open]);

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

    setPagina(idx >= 0 ? Math.floor(idx / NIVELES_POR_PAGINA) : 0);
    setDireccion(null);
  }, [open, listaTemas, temaActual]);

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

  function manejarToqueInicial(item, e) {
    puntoInicioToque.current = {
      x: e.clientX,
      y: e.clientY,
    };
  }

  function fueArrastre(e) {
    const inicio = puntoInicioToque.current;
    if (!inicio) return false;

    const dx = e.clientX - inicio.x;
    const dy = e.clientY - inicio.y;

    return Math.sqrt(dx * dx + dy * dy) > UMBRAL_ARRASTRE;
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

  const totalPaginas = Math.max(
    1,
    Math.ceil(temasFiltrados.length / NIVELES_POR_PAGINA)
  );

  const paginaActual = Math.min(pagina, totalPaginas - 1);

  const temasPagina = temasFiltrados.slice(
    paginaActual * NIVELES_POR_PAGINA,
    paginaActual * NIVELES_POR_PAGINA + NIVELES_POR_PAGINA
  );

  const filasPorPagina = Math.ceil(temasPagina.length / COLUMNAS);
  const filasVisibles = [];

  for (let r = 0; r < filasPorPagina; r++) {
    filasVisibles.push({
      filaIndex: r,
      fila: temasPagina.slice(r * COLUMNAS, r * COLUMNAS + COLUMNAS),
    });
  }

  filasVisibles.reverse();

  function irAPagina(nueva) {
    if (nueva === paginaActual || nueva < 0 || nueva >= totalPaginas) {
      return;
    }

    setDireccion(nueva > paginaActual ? "up" : "down");
    setPagina(nueva);
  }

  const hayNavegacion = totalPaginas > 1;
  const puedeIrPaginaAnterior = paginaActual > 0;
  const puedeIrPaginaSiguiente = paginaActual < totalPaginas - 1;

  /*
    Mide .levels-nav__pages (el espacio central entre flechas). Su ancho no
    depende del número de botones, porque es flex:1 con min-width:0, así que
    no hay bucle de renderizado. Se vuelve a medir al cambiar su tamaño.
  */
  useLayoutEffect(() => {
    const el = navPagesRef.current;
    if (!el || !hayNavegacion) return undefined;

    const medir = () => {
      if (!el.isConnected) return;

      const siguiente = medirPaginacion(el);
      if (siguiente.ancho === 0) return;

      setMedicion((prev) =>
        mismaMedicion(prev, siguiente) ? prev : siguiente
      );
    };

    medir();

    if (typeof ResizeObserver === "undefined") {
      window.addEventListener("resize", medir);

      return () => {
        window.removeEventListener("resize", medir);
      };
    }

    const observador = new ResizeObserver(medir);
    observador.observe(el);

    return () => observador.disconnect();
  }, [hayNavegacion, open]);

  const elementosPaginacion = armarPaginacion(
    totalPaginas,
    paginaActual,
    medicion.ancho,
    medicion
  );

  useEffect(() => {
    if (!open) return undefined;

    const id = requestAnimationFrame(() => {
      const el = modalRef.current;

      if (el) {
        el.scrollTop = el.scrollHeight;
      }
    });

    return () => cancelAnimationFrame(id);
  }, [open, paginaActual]);

  return (
    <div
      ref={modalRef}
      className={`levels-modal ${open ? "" : "is-closed"}`}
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
                <input
                  autoComplete="off"
                  type="search"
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
                  className="home-search-input"
                />


                {inputEnfocado && (
                  <div className="home-search-results">
                    {temasDesplegable.length === 0 && (
                      <p className="search-empty">
                        Ningún tema coincide con "{textoInput}".
                      </p>
                    )}

                    {temasDesplegable.map(({ item, index }, idx) => (
                      <button
                        key={index}
                        type="button"
                        onMouseDown={(e) => {
                          e.preventDefault();
                          onSelectTema(item);
                          onClose();
                        }}
                        className={`home-search-result ${
                          item.tema === temaActual || idx === focusedIdx
                            ? "is-focused"
                            : ""
                        }`}
                      >
                        <p>
                          <span className="home-search-result__num">
                            {index + 1}){" "}
                          </span>
                          <ResaltarCoincidencia
                            texto={item.tema}
                            query={textoInput}
                          />
                        </p>
                      </button>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>
        </div>

        <div
          key={paginaActual}
          className={`levels-map ${
            direccion ? `levels-map--anim-${direccion}` : ""
          }`}
          style={{ "--cols": COLUMNAS }}
        >
          {filasVisibles.map(({ fila, filaIndex }) => (
            <div
              key={filaIndex}
              className={`levels-map__row ${
                filaIndex % 2 === 1 ? "levels-map__row--reverse" : ""
              }`}
            >
              {Array.from({ length: COLUMNAS }).map((_, posicion) => {
                const celda = fila[posicion];

                if (!celda) {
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

                const { item, index } = celda;
                const esTemaActual = item.tema === temaActual;
                const esArmado = activeIndex === index;
                const conectaFila = posicion < fila.length - 1;

                const hayFilaSiguiente =
                  temasPagina.length > (filaIndex + 1) * COLUMNAS;

                const conectaArriba =
                  posicion === COLUMNAS - 1 && hayFilaSiguiente;

                const estrellasTema = estrellasDe(item);
                const bloqueado = estaBloqueado(index);

                return (
                  <div
                    key={index}
                    className={`level-cell ${
                      conectaFila ? "level-cell--h" : ""
                    } ${conectaArriba ? "level-cell--v" : ""} ${
                      bloqueado ? "level-cell--bloqueado" : ""
                    } ${esArmado ? "level-cell--armado" : ""}`}
                  >
                    {(APP_PAGO && tieneLicencia()) && estrellasTema > 0 && (
                      <div
                        className="level-cell__estrellas"
                        aria-hidden="true"
                      >
                        {[1, 2, 3].map((n) => (
                          <span
                            key={n}
                            className={
                              n <= estrellasTema ? "is-activa" : "is-vacia"
                            }
                          >
                            ★
                          </span>
                        ))}
                      </div>
                    )}

                    {esArmado && (
                      <span className="level-cell__nombre">{item.tema}</span>
                    )}

                    <button
                      type="button"
                      className={`level-btn ${
                        esTemaActual ? "is-current" : ""
                      } ${esArmado ? "is-armado" : ""} ${
                        bloqueado ? "is-bloqueado" : ""
                      }`}
                      aria-disabled={bloqueado || undefined}
                      aria-label={
                        bloqueado
                          ? `Nivel ${index + 1}, bloqueado`
                          : undefined
                      }
                      onPointerDown={(e) => manejarToqueInicial(item, e)}
                      onClick={(e) => {
                        e.stopPropagation();

                        if (fueArrastre(e)) {
                          puntoInicioToque.current = null;
                          return;
                        }

                        puntoInicioToque.current = null;
                        manejarClickTema(item, index, e.currentTarget);
                      }}
                    >
                      <span className="level-btn__numero">{index + 1}</span>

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

        {totalPaginas > 1 && (
          <div className="levels-nav">
            <button
              type="button"
              className="levels-nav__arrow"
              onClick={() => irAPagina(paginaActual - 1)}
              disabled={!puedeIrPaginaAnterior}
              aria-label="Ir a los niveles anteriores"
              title={
                puedeIrPaginaAnterior
                  ? "Niveles anteriores"
                  : "Ya estás en la primera página"
              }
            >
              <i className="fa-solid fa-arrow-down" aria-hidden="true" />
            </button>

            <div className="levels-nav__pages" ref={navPagesRef}>
              {elementosPaginacion.map((n, i) =>
                typeof n === "string" ? (
                  <span
                    key={`${n}-${i}`}
                    className="levels-nav__gap"
                    aria-hidden="true"
                  >
                    …
                  </span>
                ) : (
                  <button
                    key={n}
                    type="button"
                    className={`levels-nav__btn ${
                      n === paginaActual ? "is-activa" : ""
                    }`}
                    aria-label={`Página ${n + 1}`}
                    aria-current={n === paginaActual ? "page" : undefined}
                    onClick={() => irAPagina(n)}
                  >
                    {n + 1}
                  </button>
                )
              )}
            </div>

            <button
              type="button"
              className="levels-nav__arrow"
              onClick={() => irAPagina(paginaActual + 1)}
              disabled={!puedeIrPaginaSiguiente}
              aria-label="Ir a los niveles siguientes"
              title={
                puedeIrPaginaSiguiente
                  ? "Niveles siguientes"
                  : "Ya estás en la última página"
              }
            >
              <i className="fa-solid fa-arrow-up" aria-hidden="true" />
            </button>
          </div>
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
            className="levels-modal__ayuda"
            onClick={() => setAyudaAbierta(true)}
            aria-label="Ayuda del mapa de temas"
            title="Ayuda"
          >
            <i className="fa-solid fa-circle-question" />
          </button>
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
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
}