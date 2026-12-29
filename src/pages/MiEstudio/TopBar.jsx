import { useState, useRef, useEffect } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router-dom";
import { useAutoHideHeader } from "../../hooks/useAutoHideHeader";
import { useMusicaFondo, abrirListaMusica } from "../../lib/musicaFondo";
import { APP_PAGO } from "../../lib/plataforma";
import { tieneLicencia } from "../../lib/licencia";
import { esAppInstalada } from "../../lib/limitesWeb";
import { buscarActualizacion, VERSION_APP } from "../../lib/version";
import AjustesMenu from "../../components/AjustesMenu";
import { Cronometro } from "../../components/RelojPared";
import RelojOculto from "../../components/RelojOculto";
import TutorialModal from "../../components/TutorialModal";
import { tutorialDeEtapa } from "../../data/tutoriales";

const URL_WEB = "https://poncedeve.github.io/MarcStudy/";

function SideDrawer({ title, isOpen, onClose, children }) {
  return createPortal(
    <>
      {isOpen && (
        <div
          className="offcanvas-backdrop fade show"
          onClick={onClose}
        />
      )}
      <div
        className={`offcanvas offcanvas-end topbar__drawer ${
          isOpen ? "show" : ""
        }`}
        tabIndex="-1"
        aria-hidden={!isOpen}
      >
        <div className="offcanvas-header topbar__drawer-header">
          <h3 className="offcanvas-title topbar__drawer-title">
            {title}
          </h3>
          <button
            type="button"
            className="topbar__drawer-close"
            onClick={onClose}
            aria-label="Cerrar"
          >
            <i className="fa-solid fa-times" />
          </button>
        </div>
        <div className="offcanvas-body topbar__drawer-list">
          {children}

          <div className="topbar__drawer-version">
            Versión {VERSION_APP}
          </div>
        </div>
      </div>
    </>,
    document.body
  );
}

export default function TopBar({
  tema,
  curso,
  stage,
  esIngles = false,
  onAbrirBuscador,
  onAbrirTemas,
  onAbandonarPregunta,
  onIrInicio,
  onVolverTeoria,
  temasOpen = false,
  claveCronometro,
  cronometroPausado = false,
}) {
  const [menuMobileOpen, setMenuMobileOpen] = useState(false);
  const [tutorialAbierto, setTutorialAbierto] = useState(false);

  // Cada etapa (teoría, práctica, examen) tiene su tutorial; en resultados no hay.
  // Los temas de inglés siempre usan el tutorial de inglés, sin importar la etapa.
  // En "tema completado" no hay tutorial: ninguno describe esa pantalla.
  const idTutorial =
    stage === "finished" ? null : esIngles ? "inglesNivel" : tutorialDeEtapa(stage);

  useAutoHideHeader(menuMobileOpen);

  const { musicaOn } = useMusicaFondo();

  const [pantallaCompleta, setPantallaCompleta] = useState(
    () => !!document.fullscreenElement
  );

  useEffect(() => {
    const onCambio = () =>
      setPantallaCompleta(!!document.fullscreenElement);

    document.addEventListener("fullscreenchange", onCambio);

    return () =>
      document.removeEventListener("fullscreenchange", onCambio);
  }, []);

  function alternarPantallaCompleta() {
    if (!document.fullscreenElement) {
      document.documentElement
        .requestFullscreen?.()
        .catch(() => {});
    } else if (document.exitFullscreen) {
      document.exitFullscreen();
    }
  }

  // El enlace siempre apunta a la web, también desde el APK y el EXE.
  async function compartirTema() {
    const url = URL_WEB + window.location.search;
    try {
      if (navigator.share) {
        await navigator.share({ title: tema, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      window.alert("Enlace del tema copiado.");
    } catch (e) {
      // Si cerró la ventana de compartir, no hay nada que avisar.
      if (e?.name !== "AbortError") window.prompt("Copia el enlace:", url);
    }
  }

  // Mismos controles que en el encabezado de Inicio: el atajo se
  // muestra para que el usuario sepa qué tecla usar.
  const controlesMedia = [
    {
      key: "compartir",
      label: "Compartir tema",
      icon: "fa-solid fa-share-nodes",
      onClick: compartirTema,
    },
    {
      key: "pantalla",
      label: pantallaCompleta ? "Minimizar" : "Maximizar",
      atajo: "F",
      icon: pantallaCompleta
        ? "fa-solid fa-compress"
        : "fa-solid fa-expand",
      onClick: alternarPantallaCompleta
    },
    ...((APP_PAGO && tieneLicencia())
      ? [
        {
          key: "musica",
          label: "Música de fondo",
          atajo: "M",
          icon: musicaOn
            ? "fa-solid fa-volume-high"
            : "fa-solid fa-volume-xmark",
          onClick: abrirListaMusica
        }
      ]
      : []),

    // El tutorial de la etapa actual vive en Ajustes (igual que en AppHeader).
    ...(idTutorial
      ? [
        {
          key: "tutorial",
          label: "Ver tutorial",
          icon: "fa-solid fa-circle-question",
          onClick: () => setTutorialAbierto(true),
        },
      ]
      : []),

    // Solo en el APK y el EXE: abre la web para ver si hay una versión nueva.
    ...(esAppInstalada()
      ? [
        {
          key: "actualizar",
          label: "Buscar actualización",
          icon: "fa-solid fa-cloud-arrow-down",
          onClick: buscarActualizacion,
        },
      ]
      : []),
  ];

  const topbarRef = useRef(null);

  const esPregunta =
    stage === "question" || stage === "exam";

  // En los resultados del examen, el título curso/tema se reemplaza por
  // un botón "Volver" que regresa a la teoría.
  const esResultados =
    stage === "results" &&
    typeof onVolverTeoria === "function";

  const wrapperRef = useRef(null);
  const temaRef = useRef(null);
  const [temaOverflows, setTemaOverflows] = useState(false);

  useEffect(() => {
    const checkOverflow = () => {
      const wrapper = wrapperRef.current;
      const temaElement = temaRef.current;

      if (!wrapper || !temaElement) return;

      const firstText = temaElement.children[0];

      if (!firstText) {
        setTemaOverflows(false);
        return;
      }

      const wrapperWidth = wrapper.clientWidth;
      const textWidth = firstText.scrollWidth;
      const overflows = textWidth > wrapperWidth;

      setTemaOverflows(overflows);

      if (overflows) {
        wrapper.style.setProperty(
          "--scroll-dist",
          `${-(textWidth + 40)}px`
        );
      } else {
        wrapper.style.removeProperty("--scroll-dist");
      }
    };

    checkOverflow();

    const observer = new ResizeObserver(checkOverflow);

    if (wrapperRef.current) {
      observer.observe(wrapperRef.current);
    }

    window.addEventListener("resize", checkOverflow);

    return () => {
      observer.disconnect();
      window.removeEventListener("resize", checkOverflow);
    };
  }, [tema, esResultados]);

  const pomodoroTo = `/pomodoro?curso=${encodeURIComponent(
    curso
  )}&tema=${encodeURIComponent(tema)}`;

  const repasoTo = "/repaso";

  const botonesPrincipales = [
    {
      title: "Ir a Inicio",
      label: "Inicio",
      fullLabel: "Ir a Inicio",
      icon: "fa-solid fa-house",
      onClick: onIrInicio,
    },
    {
      title: "Buscar otro tema",
      label: "Buscar",
      fullLabel: "Buscar tema",
      icon: "fa-solid fa-magnifying-glass",
      onClick: onAbrirBuscador,
    },
    {
      title: "Ir a Mis Repasos",
      label: "Repaso",
      fullLabel: "Mis Repasos",
      icon: "fa-solid fa-calendar-check",
      to: repasoTo,
    },
    {
      title: "Ir al Pomodoro",
      label: "Pomodoro",
      fullLabel: "Pomodoro",
      icon: "fa-solid fa-hourglass-half",
      to: pomodoroTo,
    },
  ];

  // Preguntas y examen del tema: sin Abandonar en la barra. La entrega
  // y Ant./Sig. van abajo (en el examen, dentro de TemaExamenView).
  const botonesVisibles = esPregunta ? [] : [...botonesPrincipales];

  // En "pregunta" el botón Abandonar ya se muestra
  // directo en el nav; no hace falta el menú de hamburguesa duplicándolo.
  const botonesMenu = esPregunta
    ? []
    : botonesVisibles;

  const renderBoton = (
    b,
    cls,
    closeFn = () => {}
  ) => {
    const content = (
      <>
        <i className={`${b.icon} topbar__btn-icon`} />
        <span className="topbar__btn-title">
          {b.label}
        </span>
      </>
    );

    const handleClick = () => {
      if (b.onClick) {
        b.onClick();
      }

      closeFn();
    };

    const buttonClass =
      `${cls} ${b.className || ""}`.trim();

    if (b.to) {
      return (
        <Link
          key={b.title || b.label}
          to={b.to}
          title={b.title}
          className={buttonClass}
          onClick={closeFn}
        >
          {content}
        </Link>
      );
    }

    return (
      <button
        key={b.title || b.label}
        type="button"
        onClick={handleClick}
        title={b.title}
        className={buttonClass}
      >
        {content}
      </button>
    );
  };

  const renderFila = (
    b,
    closeFn = () => {}
  ) => {
    const content = (
      <>
        <span className="topbar__drawer-item-label">
          {b.fullLabel || b.label}
        </span>
        <i
          className={`${b.icon} topbar__drawer-item-icon`}
        />
      </>
    );

    const handleClick = () => {
      if (b.onClick) {
        b.onClick();
      }

      closeFn();
    };

    if (b.to) {
      return (
        <Link
          key={b.title || b.label}
          to={b.to}
          title={b.title}
          className="topbar__drawer-item"
          onClick={closeFn}
        >
          {content}
        </Link>
      );
    }

    return (
      <button
        key={b.title || b.label}
        type="button"
        onClick={handleClick}
        title={b.title}
        className="topbar__drawer-item"
      >
        {content}
      </button>
    );
  };

  return (
    <div className="topbar-wrapper">
      <div
        className={`topbar${botonesMenu.length === 0 ? " topbar--sin-menu" : ""}`}
        ref={topbarRef}
      >
        <div className="topbar__inner">
          <div
            className={`topbar__content-box${
              esPregunta && !esResultados
                ? " topbar__content-box--reloj"
                : ""
            }`}
          >
            {esResultados ? (
              <button
                type="button"
                className="topbar__volver-btn"
                onClick={onVolverTeoria}
                title="Volver a la teoría"
              >
                <i className="fa-solid fa-arrow-left topbar__volver-icon" />
                <span className="topbar__volver-label">
                  Volver
                </span>
              </button>
            ) : esPregunta ? (
              <RelojOculto
                contenedorRef={topbarRef}
                clave={claveCronometro}
              >
                <Cronometro
                  clave={claveCronometro}
                  pausado={cronometroPausado}
                />
              </RelojOculto>
            ) : (
              <button
                type="button"
                className="topbar__title-btn"
                onClick={onAbrirTemas}
                title="Ver mapa de temas de este curso"
              >
                <div className="topbar__title-box">
                  <div className="topbar__info-box">
                    <div
                      className="topbar__tema-wrapper"
                      ref={wrapperRef}
                    >
                      <span
                        ref={temaRef}
                        className={`topbar__tema ${
                          temaOverflows
                            ? "topbar__tema--marquee"
                            : ""
                        }`}
                      >
                        <span>{tema}</span>

                        {temaOverflows && (
                          <span aria-hidden="true">
                            {tema}
                          </span>
                        )}
                      </span>
                    </div>

                    <span className="topbar__curso topbar__curso--clickable">
                      {curso}
                    </span>
                  </div>

                  <span
                    className={`topbar__expand-icon ${
                      temasOpen ? "is-open" : ""
                    }`}
                    aria-hidden="true"
                  />
                </div>
              </button>
            )}
          </div>

          <div className="topbar__controls">
            {botonesVisibles.length > 0 && (
              <div
                className={`topbar__nav ${
                  esPregunta
                    ? "topbar__nav--question"
                    : ""
                }`}
              >
                {botonesVisibles.map((b) =>
                  renderBoton(
                    b,
                    "topbar__nav-btn"
                  )
                )}
              </div>
            )}

            <AjustesMenu controles={controlesMedia} />

            {/* Botones sueltos anteriores (ahora van dentro de AjustesMenu):
            {controlesMedia.map((c) => (
              <button
                key={c.key}
                type="button"
                className="topbar__control-btn topbar__control-btn--media"
                onClick={c.onClick}
                title={`${c.label} (tecla ${c.atajo})`}
                aria-label={`${c.label} (tecla ${c.atajo})`}
              >
                <i className={c.icon} />
              </button>
            ))}
            */}

            {(
              <button
                type="button"
                onClick={() =>
                  setMenuMobileOpen(true)
                }
                title="Menú"
                className="topbar__nav-btn topbar__hamburger"
              >
                <i className="fa-solid fa-gear topbar__btn-icon" />
                <span className="topbar__btn-title">Menú</span>
              </button>
            )}
          </div>
        </div>

        <SideDrawer
          title="Menú"
          isOpen={menuMobileOpen}
          onClose={() =>
            setMenuMobileOpen(false)
          }
        >
          {botonesMenu.map((b) =>
            renderFila(
              b,
              () =>
                setMenuMobileOpen(false)
            )
          )}
        </SideDrawer>
      </div>

      {tutorialAbierto && idTutorial && (
        <TutorialModal
          // key: si cambia la etapa con el tutorial abierto, se reinicia con el que toca.
          key={idTutorial}
          id={idTutorial}
          onCerrar={() => setTutorialAbierto(false)}
        />
      )}
    </div>
  );
}