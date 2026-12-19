import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import AppHeader from "../../components/AppHeader";
import SearchModal from "../../components/SearchModal";
import { useAtajoBuscador } from "../../hooks/useAtajoBuscador";
import { URL_APK, URL_EXE } from "../../lib/configTienda";
import { useDescargaOculta } from "../../lib/descargaOculta";
import { VERSION_APP, compararVersiones, esVersionValida } from "../../lib/version";

// Página a la que lleva «Buscar actualización» (APK y EXE). Compara la versión
// instalada, que llega en la dirección (?v=1.0.0), con la de esta web, que es
// siempre la más reciente, y ofrece la descarga si hay una nueva.
export default function ActualizarPage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const oculta = useDescargaOculta();
  const [searchOpen, setSearchOpen] = useState(false);

  useAtajoBuscador(() => setSearchOpen(true));

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, []);

  const pedida = params.get("v");
  const instalada = esVersionValida(pedida) ? pedida : null;
  const hayNueva = instalada ? compararVersiones(VERSION_APP, instalada) > 0 : false;
  const alDia = !!instalada && !hayNueva;

  const esAndroid = /Android/i.test(navigator.userAgent);
  const dispositivo = esAndroid
    ? { url: URL_APK, texto: "Descargar para Android", icono: "fa-brands fa-android" }
    : /Windows/i.test(navigator.userAgent)
      ? { url: URL_EXE, texto: "Descargar para Windows", icono: "fa-brands fa-windows" }
      : null;

  // Quien llega desde la app (trae su versión) puede descargar. Quien entra directo a esta
  // dirección solo si la descarga ya está desbloqueada en este dispositivo.
  const puedeDescargar = !!dispositivo && !alDia && (!!instalada || !oculta);

  let etiqueta = "Última versión";
  let titulo = "MarcStudy " + VERSION_APP;
  let texto = `La versión más reciente de MarcStudy es la ${VERSION_APP}.`;
  if (hayNueva) {
    etiqueta = "Actualización disponible";
    titulo = "Hay una versión nueva";
    texto = `Tienes la versión ${instalada} y la más reciente es la ${VERSION_APP}.`;
  } else if (alDia) {
    etiqueta = "Actualizaciones";
    titulo = "Tu app está al día";
    texto = `Tienes la versión ${instalada} y no hay una más nueva publicada.`;
  }

  return (
    <>
      <AppHeader section="actualizar" onAbrirBuscador={() => setSearchOpen(true)} />

      <main className="licencia">
        <section className="licencia__hero">
          <p className="licencia__etiqueta">{etiqueta}</p>
          <h1 className="licencia__titulo">{titulo}</h1>
          <p className="licencia__intro">{texto}</p>
        </section>

        <section className="licencia__cta">
          {puedeDescargar && (
            <div className="licencia__botones">
              <button
                type="button"
                className="licencia__btn licencia__btn--primary"
                onClick={() => {
                  window.location.href = dispositivo.url;
                }}
              >
                <i className={dispositivo.icono} aria-hidden="true" />
                {dispositivo.texto}
              </button>
            </div>
          )}

          {puedeDescargar && esAndroid && (
            <p className="licencia__nota">
              Si Android no te deja instalarla encima de la anterior, exporta tu progreso,
              desinstala la anterior e instala la nueva.
            </p>
          )}
        </section>
      </main>

      <SearchModal
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        onSelect={(item) => {
          setSearchOpen(false);
          navigate(`/?q=${encodeURIComponent(item.type === "curso" ? item.nombre : item.tema)}`);
        }}
      />
    </>
  );
}
