import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import AppHeader from "../../components/AppHeader";
import SearchModal from "../../components/SearchModal";
import { useAtajoBuscador } from "../../hooks/useAtajoBuscador";
import { URL_EXE, EXIGIR_LICENCIA } from "../../lib/configTienda";
import { useDescargaOculta } from "../../lib/descargaOculta";
import { esAppInstalada } from "../../lib/limitesWeb";

// Pantalla de venta
const PRECIO = "7";

const INCLUYE = [
  { icono: "fa-user-group", titulo: "Duelos sin límite", texto: "Reta a tus amigos cuantas veces quieras.", listo: true },
  { icono: "fa-music", titulo: "Música de fondo", texto: "Estudia con música suave mientras repasas.", listo: true },
  { icono: "fa-clock-rotate-left", titulo: "Historial de simulacros", texto: "Guarda cada intento en tu dispositivo.", listo: true },
  { icono: "fa-chart-line", titulo: "Estadísticas de estudio", texto: "Mira tu avance y tu tiempo de estudio.", listo: true },
  { icono: "fa-file-export", titulo: "Exporta tu progreso", texto: "Pásalo a otro equipo con un archivo.", listo: true },
  { icono: "fa-bell", titulo: "Recordatorios de repaso", texto: "Avisos para no olvidar lo que ya estudiaste.", listo: true },
];

const GRATIS = [
  "Todo el contenido educativo, completo",
  "Simulacros con tus resultados",
  "Repaso espaciado y horario",
  "Audio y búsqueda inteligente",
];

export default function LicenciaPage() {
  const navigate = useNavigate();

  const [searchOpen, setSearchOpen] = useState(false);
  const [confirmacion, setConfirmacion] = useState(null);

  useAtajoBuscador(() => setSearchOpen(true));

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, []);

  const enApp = esAppInstalada();
  const oculta = useDescargaOculta();

  const esAndroid = /Android/i.test(navigator.userAgent);
  const dispositivo =
    /Windows/i.test(navigator.userAgent) && URL_EXE
      ? { url: URL_EXE, texto: `Ver en Microsoft Store · S/ ${PRECIO}`, icono: "fa-brands fa-microsoft" }
      : null;

  const cerrarConfirmacion = () => {
    setConfirmacion(null);
  };

  return (
    <>
      <AppHeader
        section="licencia"
        onAbrirBuscador={() => setSearchOpen(true)}
      />

      <main className="licencia">

        {/* HERO */}
        <section className="licencia__hero">
          <span className="licencia__flotante licencia__flotante--1">
            <i className="fa-solid fa-trophy" />
          </span>

          <span className="licencia__flotante licencia__flotante--2">
            <i className="fa-solid fa-star" />
          </span>

          <span className="licencia__flotante licencia__flotante--3">
            <i className="fa-solid fa-bolt" />
          </span>

          <p className="licencia__etiqueta">
            MarcStudy App
          </p>

          <h1 className="licencia__titulo">
            Descarga la app
          </h1>

          <p className="licencia__intro">
            {`Instala MarcStudy en tu computadora y usa funciones que la web no tiene. Cuesta S/ ${PRECIO} en Microsoft Store.`}
          </p>

        </section>

        {/* FUNCIONES DE LA LICENCIA */}
        <section className="licencia__seccion">
          <h2 className="licencia__subtitulo">
            Lo que trae la app
          </h2>

          <div className="licencia__grid">
            {INCLUYE.map((f) => (
              <article
                key={f.titulo}
                className={`licencia__card ${f.listo ? "" : "is-proximo"}`}
              >
                <i
                  className={`fa-solid ${f.icono} licencia__card-icono`}
                  aria-hidden="true"
                />

                <h3 className="licencia__card-titulo">
                  {f.titulo}

                  {!f.listo && (
                    <span className="licencia__badge">
                      Pronto
                    </span>
                  )}
                </h3>

                <p className="licencia__card-texto">
                  {f.texto}
                </p>
              </article>
            ))}
          </div>
        </section>

        {/* FUNCIONES GRATUITAS */}
        <section className="licencia__seccion licencia__gratis">
          <h2 className="licencia__subtitulo">
            Y siempre gratis
          </h2>

          <ul className="licencia__lista">
            {GRATIS.map((t) => (
              <li key={t}>
                <i
                  className="fa-solid fa-circle-check"
                  aria-hidden="true"
                />
                {t}
              </li>
            ))}
          </ul>
        </section>

        {/* ACCIONES */}
        <section className="licencia__cta">
          {!enApp && dispositivo && !oculta && (
            <div className="licencia__botones">


              {!enApp && dispositivo && !oculta && (
                <button
                  type="button"
                  className={`licencia__btn licencia__btn--primary`}
                  onClick={() => setConfirmacion("descarga")}
                >
                  <i
                    className={dispositivo.icono}
                    aria-hidden="true"
                  />
                  {dispositivo.texto}
                </button>
              )}

            </div>
          )}

          {esAndroid && !enApp && <p className="licencia__nota">Próximamente en Play Store.</p>}

          {!esAndroid && !dispositivo && !enApp && (
            <p className="licencia__nota">
              Disponible para Windows en Microsoft Store. Próximamente en Play Store.
            </p>
          )}
        </section>

      </main>

      {/* VENTANA DE CONFIRMACIÓN */}
      {confirmacion && (
        <div
          className="licencia__modal-fondo"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) {
              cerrarConfirmacion();
            }
          }}
        >
          <section
            className="licencia__modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="licencia-modal-titulo"
          >
            <div className="licencia__modal-icono">
              <i
                className="fa-solid fa-download"
                aria-hidden="true"
              />
            </div>

            <h2 id="licencia-modal-titulo">
              MarcStudy en Microsoft Store
            </h2>

            <p>
              Se abrirá Microsoft Store para que instales MarcStudy.
            </p>

            <div className="licencia__modal-botones">
              <button
                type="button"
                className="licencia__modal-cancelar"
                onClick={cerrarConfirmacion}
              >
                Cancelar
              </button>

              <a
                className="licencia__modal-continuar"
                href={
                  dispositivo?.url
                }
                target="_blank"
                rel="noopener noreferrer"
                onClick={cerrarConfirmacion}
              >
                Abrir
              </a>
            </div>
          </section>
        </div>
      )}

      {/* BUSCADOR */}
      <SearchModal
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        onSelect={(item) => {
          setSearchOpen(false);

          navigate(
            `/?q=${encodeURIComponent(
              item.type === "curso" ? item.nombre : item.tema
            )}`
          );
        }}
      />
    </>
  );
}