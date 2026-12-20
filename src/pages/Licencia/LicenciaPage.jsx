import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import AppHeader from "../../components/AppHeader";
import SearchModal from "../../components/SearchModal";
import { useAtajoBuscador } from "../../hooks/useAtajoBuscador";
import { URL_APK, URL_EXE, URL_COMPRA, EXIGIR_LICENCIA, MOSTRAR_LOGIN } from "../../lib/configTienda";
import { comprarLicencia, puedeComprarConCulqi } from "../../lib/licencia";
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
  // Con la compra disponible (login de prueba o cobro) se muestran beneficios y precio.
  // La compra con Culqi solo existe en el APK. En el EXE y la web la página sigue siendo de descarga.
  const cobrando = MOSTRAR_LOGIN && puedeComprarConCulqi();

  const dispositivo = /Android/i.test(navigator.userAgent)
    ? {
        url: URL_APK,
        texto: "Descargar para Android",
        icono: "fa-brands fa-android",
      }
    : /Windows/i.test(navigator.userAgent)
      ? {
          url: URL_EXE,
          texto: "Descargar para Windows",
          icono: "fa-brands fa-windows",
        }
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
            {cobrando ? "MarcStudy con licencia" : "MarcStudy App"}
          </p>

          <h1 className="licencia__titulo">
            {cobrando ? "Estudia con todo el poder de la app" : "Descarga la app"}
          </h1>

          <p className="licencia__intro">
            {cobrando
              ? "Lo que aprendes sigue gratis en la web. La licencia suma funciones para tu celular o tu computadora."
              : "Instala MarcStudy en tu celular o tu computadora y usa funciones que la web no tiene. Es gratis."}
          </p>

          {cobrando && (
            <div className="licencia__precio">
              <span className="licencia__moneda">S/</span>
              <span className="licencia__valor">{PRECIO}</span>
            </div>
          )}
        </section>

        {/* FUNCIONES DE LA LICENCIA */}
        <section className="licencia__seccion">
          <h2 className="licencia__subtitulo">
            {cobrando ? "Lo que incluye" : "Lo que trae la app"}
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
          {(cobrando || (!enApp && dispositivo && !oculta)) && (
            <div className="licencia__botones">

              {cobrando && (
                <button
                  type="button"
                  className="licencia__btn licencia__btn--primary"
                  onClick={async () => {
                    const r = await comprarLicencia();
                    if (!r.ok) window.alert("No se pudo abrir la compra. Inténtalo de nuevo.");
                  }}
                >
                  <i
                    className="fa-solid fa-lock-open"
                    aria-hidden="true"
                  />
                  Comprar licencia
                </button>
              )}

              {!enApp && dispositivo && !oculta && (
                <button
                  type="button"
                  className="licencia__btn licencia__btn--secundario"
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

          {!dispositivo && !enApp && (
            <p className="licencia__nota">
              Abre esta página desde tu celular Android o tu computadora
              Windows para descargar la app.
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
                className={`fa-solid ${
                  confirmacion === "compra" ? "fa-lock" : "fa-download"
                }`}
                aria-hidden="true"
              />
            </div>

            <h2 id="licencia-modal-titulo">
              {confirmacion === "compra"
                ? "Comprar licencia"
                : "Descargar MarcStudy"}
            </h2>

            <p>
              {confirmacion === "compra"
                ? `La licencia cuesta S/ ${PRECIO}. Serás dirigido a la página de compra para adquirirla y acceder a las funciones incluidas.`
                : cobrando
                  ? "Vas a instalar MarcStudy como una aplicación en tu dispositivo. Ten en cuenta que la descarga no desbloquea funciones adicionales ni beneficios de pago. Tendrás prácticamente la misma experiencia que en la versión web."
                  : "Vas a instalar MarcStudy como una aplicación en tu dispositivo. Es gratis e incluye funciones que la web no tiene."}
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
                  confirmacion === "compra"
                    ? URL_COMPRA
                    : dispositivo?.url
                }
                target="_blank"
                rel="noopener noreferrer"
                onClick={cerrarConfirmacion}
              >
                {confirmacion === "compra"
                  ? "Continuar"
                  : "Descargar"}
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