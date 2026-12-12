import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import AppHeader from "../../components/AppHeader";
import SearchModal from "../../components/SearchModal";
import { useAtajoBuscador } from "../../hooks/useAtajoBuscador";
import { URL_APK, URL_EXE, URL_COMPRA } from "../../lib/configTienda";
import { esAppInstalada } from "../../lib/limitesWeb";

// Pantalla de venta: se muestra antes de cualquier descarga o compra.
// El precio se define aquí. Por ahora es un marcador (00).
const PRECIO = "00";

const INCLUYE = [
  { icono: "fa-user-group", titulo: "Duelos sin límite", texto: "Reta a tus amigos cuantas veces quieras.", listo: true },
  { icono: "fa-music", titulo: "Música de fondo", texto: "Estudia con música suave mientras repasas.", listo: true },
  { icono: "fa-clock-rotate-left", titulo: "Historial de simulacros", texto: "Guarda cada intento en tu dispositivo.", listo: false },
  { icono: "fa-chart-line", titulo: "Estadísticas de estudio", texto: "Mira tu avance y tu tiempo de estudio.", listo: false },
  { icono: "fa-file-export", titulo: "Exporta tu progreso", texto: "Pásalo a otro equipo con un archivo.", listo: false },
  { icono: "fa-bell", titulo: "Recordatorios de repaso", texto: "Avisos para no olvidar lo que ya estudiaste.", listo: false },
];

const GRATIS = [
  "Todo el contenido educativo, completo",
  "Simulacros con tus resultados",
  "Repaso espaciado y horario",
  "Audio y búsqueda inteligente",
];

export default function LicenciaPage() {
  // Al entrar desde otra pantalla, empieza arriba (sin animación de desplazamiento).
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, []);
  const navigate = useNavigate();
  const [searchOpen, setSearchOpen] = useState(false);
  useAtajoBuscador(() => setSearchOpen(true));
  const enApp = esAppInstalada();
  const dispositivo = /Android/i.test(navigator.userAgent)
    ? { url: URL_APK, texto: "Descargar para Android", icono: "fa-brands fa-android" }
    : /Windows/i.test(navigator.userAgent)
      ? { url: URL_EXE, texto: "Descargar para Windows", icono: "fa-brands fa-windows" }
      : null;
  const base = import.meta.env.BASE_URL;

  return (
    <>
    <AppHeader section="licencia" onAbrirBuscador={() => setSearchOpen(true)} />
    <main className="licencia">
      <section className="licencia__hero">
        <img className="licencia__logo" src={`${base}icon.png`} alt="" />
        <span className="licencia__flotante licencia__flotante--1"><i className="fa-solid fa-trophy" /></span>
        <span className="licencia__flotante licencia__flotante--2"><i className="fa-solid fa-star" /></span>
        <span className="licencia__flotante licencia__flotante--3"><i className="fa-solid fa-bolt" /></span>
        <p className="licencia__etiqueta">MarcStudy con licencia</p>
        <h1 className="licencia__titulo">Estudia con todo el poder de la app</h1>
        <p className="licencia__intro">
          Lo que aprendes sigue gratis en la web. La licencia suma funciones
          para tu celular y tu computadora.
        </p>
        <div className="licencia__precio">
          <span className="licencia__moneda">S/</span>
          <span className="licencia__valor">{PRECIO}</span>
        </div>
      </section>

      <section className="licencia__seccion">
        <h2 className="licencia__subtitulo">Lo que incluye</h2>
        <div className="licencia__grid">
          {INCLUYE.map((f) => (
            <article key={f.titulo} className={`licencia__card ${f.listo ? "" : "is-proximo"}`}>
              <i className={`fa-solid ${f.icono} licencia__card-icono`} aria-hidden="true" />
              <h3 className="licencia__card-titulo">
                {f.titulo}
                {!f.listo && <span className="licencia__badge">Pronto</span>}
              </h3>
              <p className="licencia__card-texto">{f.texto}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="licencia__seccion licencia__gratis">
        <h2 className="licencia__subtitulo">Y siempre gratis</h2>
        <ul className="licencia__lista">
          {GRATIS.map((t) => (
            <li key={t}>
              <i className="fa-solid fa-circle-check" aria-hidden="true" />
              {t}
            </li>
          ))}
        </ul>
      </section>

      <section className="licencia__cta">
        {URL_COMPRA && !enApp && (
          <a className="licencia__btn licencia__btn--primary" href={URL_COMPRA} target="_blank" rel="noopener noreferrer">
            <i className="fa-solid fa-lock-open" aria-hidden="true" /> Comprar licencia
          </a>
        )}
        {dispositivo && !enApp && (
          <a className="licencia__btn licencia__btn--secundario" href={dispositivo.url} target="_blank" rel="noopener noreferrer">
            <i className={dispositivo.icono} aria-hidden="true" /> {dispositivo.texto}
          </a>
        )}
        {!dispositivo && !enApp && (
          <p className="licencia__nota">
            Abre esta página desde tu celular Android o tu computadora Windows para descargar la app.
          </p>
        )}
        <Link className="licencia__volver" to="/">Seguir estudiando en la web</Link>
      </section>
    </main>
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
