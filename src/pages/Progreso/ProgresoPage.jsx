import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Capacitor } from "@capacitor/core";
import AppHeader from "../../components/AppHeader";
import { GraficoCursos, GraficoPuntajes } from "../../components/GraficosProgreso";
import { AREAS_UNMSM } from "../../data/distribucionExamenUNMSM";
import { calcularEstadisticas, formatearMinutos } from "../../lib/estadisticas";
import { leerHistorial } from "../../lib/historialSimulacros";
import { exportarProgreso, leerRespaldo, aplicarRespaldo } from "../../lib/respaldo";
import { sincronizarAvisosEscritorio } from "../../utils/notificacionesEscritorio";
import {
  leerRecordatorios,
  guardarRecordatorios,
  HORAS_DISPONIBLES,
  MAX_HORAS,
} from "../../lib/recordatorios";

// Iconos SVG con el mismo trazo (1.5 sobre 24) para toda la pantalla.
const RUTAS = {
  reloj: (
    <>
      <circle cx="12" cy="12" r="8" />
      <path d="M12 8v4l2.5 2" />
    </>
  ),
  fuego: <path d="M12 3c1.5 3 5 5 5 9.5A5 5 0 0 1 7 12.5c0-2.2 1.2-3.7 2.4-4.9.2 1.8 1 2.9 2.1 3.4C11.3 8.6 11.5 5.8 12 3z" />,
  check: (
    <>
      <circle cx="12" cy="12" r="8" />
      <path d="M8.5 12.2l2.3 2.3 4.7-4.8" />
    </>
  ),
  repaso: (
    <>
      <path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3" />
      <path d="M4.5 4.5v4h4" />
    </>
  ),
  calendario: (
    <>
      <rect x="4" y="5" width="16" height="15" rx="2" />
      <path d="M4 10h16M9 3v4M15 3v4" />
    </>
  ),
  trofeo: (
    <>
      <path d="M8 4h8v5a4 4 0 0 1-8 0z" />
      <path d="M8 6H5.5A2.5 2.5 0 0 0 8 9.5M16 6h2.5A2.5 2.5 0 0 1 16 9.5M12 13v4M9 20h6" />
    </>
  ),
  campana: (
    <>
      <path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z" />
      <path d="M10 20.5a2 2 0 0 0 4 0" />
    </>
  ),
  info: (
    <>
      <circle cx="12" cy="12" r="8" />
      <path d="M12 11v5M12 8h.01" />
    </>
  ),
  subir: <path d="M12 15V4M7.5 8.5 12 4l4.5 4.5M5 15v4h14v-4" />,
  bajar: <path d="M12 4v11M7.5 10.5 12 15l4.5-4.5M5 15v4h14v-4" />,
};

function Icono({ nombre }) {
  return (
    <svg className="progreso__icono" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      {RUTAS[nombre]}
    </svg>
  );
}

function Metrica({ icono, valor, nombre, cero }) {
  return (
    <li className={`progreso__metrica${cero ? " progreso__metrica--cero" : ""}`}>
      <Icono nombre={icono} />
      <div>
        <strong>{valor}</strong>
        <span>{nombre}</span>
      </div>
    </li>
  );
}

const fechaLarga = (ms) => new Date(ms).toLocaleDateString("es-PE", { dateStyle: "long" });
const sinResponder = (i) => i.puntaje === 0 || (i.total > 0 && i.blanco === i.total);

export default function ProgresoPage() {
  const [e] = useState(calcularEstadisticas);
  const [simulacros] = useState(leerHistorial);
  const [ajustes, setAjustes] = useState(leerRecordatorios);
  const [pendiente, setPendiente] = useState(null);
  const [mensaje, setMensaje] = useState("");
  const inputRef = useRef(null);

  const esApk = Capacitor.isNativePlatform();
  const maximo = Math.max(1, ...e.semana.map((d) => d.minutos));
  const semanaVacia = e.totalSemana === 0;
  const ultimo = simulacros[0];
  const mejorTexto = e.mejorPuntaje === null ? "—" : e.mejorPuntaje.toFixed(2);
  const nombreMejor =
    e.simulacros === 0
      ? "Mejor puntaje"
      : e.simulacros === 1
        ? "Mejor de 1 simulacro"
        : `Mejor de ${e.simulacros} simulacros`;

  const cambiarAjustes = (nuevos) => {
    setAjustes(nuevos);
    guardarRecordatorios(nuevos);
    sincronizarAvisosEscritorio(); // EXE: actualiza los avisos de Windows
  };

  const alternarHora = (h) => {
    const horas = ajustes.horas.includes(h)
      ? ajustes.horas.filter((x) => x !== h)
      : [...ajustes.horas, h].sort((a, b) => a - b);
    if (horas.length < 1 || horas.length > MAX_HORAS) return;
    cambiarAjustes({ ...ajustes, horas });
  };

  const exportar = async () => {
    try {
      const resultado = await exportarProgreso();
      if (resultado !== "cancelado") {
        setMensaje(resultado === "descargado" ? "Archivo descargado." : "Archivo compartido.");
      }
    } catch (err) {
      console.error(err);
      setMensaje("No se pudo crear el archivo. Inténtalo de nuevo.");
    }
  };

  const elegirArchivo = async (ev) => {
    const archivo = ev.target.files?.[0];
    ev.target.value = "";
    if (!archivo) return;
    setMensaje("");
    try {
      setPendiente(await leerRespaldo(archivo));
    } catch (err) {
      setPendiente(null);
      setMensaje(err.message);
    }
  };

  const confirmarImportacion = () => {
    try {
      aplicarRespaldo(pendiente);
      window.location.reload();
    } catch (err) {
      setPendiente(null);
      setMensaje(err.message);
    }
  };

  return (
    <>
      <AppHeader section="progreso" />
      <main className="progreso">
        <header className="progreso__cabecera">
          <div className="progreso__resumen-grupo">
            <h1 className="progreso__titulo">Mi progreso</h1>
          </div>
          <Link className="progreso__cta" to="/?inicio=1">
            Ir a estudiar
          </Link>
        </header>

        <section className="progreso__card" aria-labelledby="estadisticas-titulo">
          <h2 id="estadisticas-titulo" className="progreso__titulo-seccion">
            Estadísticas de estudio
          </h2>
          <ul className="progreso__metricas">
            <Metrica icono="reloj" valor={formatearMinutos(e.hoy)} nombre="Estudiado hoy" cero={e.hoy === 0} />
            <Metrica
              icono="fuego"
              valor={e.racha}
              nombre={e.racha === 1 ? "Día seguido" : "Días seguidos"}
              cero={e.racha === 0}
            />
            <Metrica icono="check" valor={e.temas} nombre="Temas completados" cero={e.temas === 0} />
            <Metrica icono="repaso" valor={e.repasosHechos} nombre="Repasos hechos" cero={e.repasosHechos === 0} />
            <Metrica
              icono="calendario"
              valor={e.repasosPendientes}
              nombre="Repasos pendientes"
              cero={e.repasosPendientes === 0}
            />
            <Metrica icono="trofeo" valor={mejorTexto} nombre={nombreMejor} cero={e.mejorPuntaje === null} />
          </ul>

          {e.porCurso.length > 0 && (
            <div className="progreso__sub">
              <h3>Temas completados por curso</h3>
              <GraficoCursos porCurso={e.porCurso} />
            </div>
          )}
        </section>

        <section className="progreso__card" aria-labelledby="evolucion-titulo">
          <div className="progreso__encabezado">
            <h2 id="evolucion-titulo" className="progreso__titulo-seccion">
              Evolución de puntajes
            </h2>
            {ultimo && sinResponder(ultimo) && (
              <span className="progreso__badge">Último sin responder</span>
            )}
          </div>
          {simulacros.length === 0 && (
            <p className="progreso__vacio">Aún no tienes simulacros. Tus puntajes aparecerán aquí.</p>
          )}
          {simulacros.length === 1 && (
            <>
              <div className="progreso__resultado">
                <strong>{ultimo.puntaje.toFixed(2)}</strong>
                <span>
                  Área {ultimo.area}: {AREAS_UNMSM[ultimo.area]}
                </span>
                <span>{fechaLarga(ultimo.fecha)}</span>
              </div>
              <p className="progreso__vacio">Te falta 1 simulacro para graficar tu tendencia.</p>
            </>
          )}
          {simulacros.length >= 2 && <GraficoPuntajes simulacros={simulacros} />}
        </section>

        <section className="progreso__card" aria-labelledby="semana-titulo">
          <div className="progreso__encabezado">
            <h2 id="semana-titulo" className="progreso__titulo-seccion">
              Últimos 7 días
            </h2>
            <p className="progreso__total">
              {semanaVacia ? "Sin actividad" : `Total: ${formatearMinutos(e.totalSemana)}`}
            </p>
          </div>
          <ol className="progreso__semana">
            {e.semana.map((d, idx) => {
              const hoy = idx === e.semana.length - 1;
              const activo = d.minutos > 0;
              return (
                <li
                  key={d.fecha}
                  className={`progreso__dia${activo ? " progreso__dia--activo" : ""}${hoy ? " progreso__dia--hoy" : ""}`}
                  aria-label={`${d.dia}: ${activo ? formatearMinutos(d.minutos) : "sin actividad"}`}
                >
                  <span className="progreso__dia-nombre">{d.dia}</span>
                  <span className="progreso__pista">
                    {activo && (
                      <span
                        className="progreso__relleno"
                        style={{ height: `${(d.minutos / maximo) * 100}%` }}
                      />
                    )}
                  </span>
                  <span className="progreso__minutos">{activo ? formatearMinutos(d.minutos) : "—"}</span>
                </li>
              );
            })}
          </ol>
          <p className="progreso__nota">Solo pomodoros terminados.</p>
        </section>

        <section className="progreso__card" aria-labelledby="recordatorios-titulo">
          <h2 id="recordatorios-titulo" className="progreso__titulo-seccion">
            <Icono nombre="campana" /> Recordatorios de repaso
          </h2>

          <label className="progreso__switch">
            <input
              type="checkbox"
              className="progreso__switch-input"
              checked={ajustes.activo}
              onChange={(ev) => cambiarAjustes({ ...ajustes, activo: ev.target.checked })}
            />
            <span className="progreso__switch-pista" aria-hidden="true" />
            <span className="progreso__switch-texto">Avisarme cuando tenga repasos pendientes</span>
          </label>

          {ajustes.activo && (
            <div className="progreso__horas-bloque">
              <div className="progreso__encabezado">
                <p className="progreso__vacio">Elige hasta {MAX_HORAS} horas.</p>
                <p className="progreso__contador">
                  {ajustes.horas.length} / {MAX_HORAS} seleccionadas
                </p>
              </div>
              <div className="progreso__horas">
                {HORAS_DISPONIBLES.map((h) => (
                  <button
                    key={h}
                    type="button"
                    aria-pressed={ajustes.horas.includes(h)}
                    onClick={() => alternarHora(h)}
                  >
                    {h}:00
                  </button>
                ))}
              </div>
              <p className="progreso__nota progreso__nota--pie">
                {esApk
                  ? "Los avisos quedan programados para los próximos 7 días al salir de la app."
                  : "Los avisos llegan a esas horas mientras MarcStudy esté abierta."}
              </p>
            </div>
          )}
        </section>

        <section className="progreso__card" aria-labelledby="exportar-titulo">
          <h2 id="exportar-titulo" className="progreso__titulo-seccion">
            Exporta tu progreso
          </h2>
          <p className="progreso__texto">Guarda un .html con tus gráficos para abrirlo o importarlo.</p>
          <p className="progreso__licencia">
            <Icono nombre="info" />
            <span>No incluye la licencia.</span>
          </p>

          <div className="progreso__acciones">
            <button type="button" className="progreso__btn progreso__btn--primario" onClick={exportar}>
              <Icono nombre="subir" /> Exportar
            </button>
            <button type="button" className="progreso__btn progreso__btn--secundario" onClick={() => inputRef.current.click()}>
              <Icono nombre="bajar" /> Importar
            </button>
          </div>
          <input
            ref={inputRef}
            type="file"
            accept=".html,.json,text/html,application/json"
            hidden
            onChange={elegirArchivo}
          />

          {pendiente && (
            <div className="progreso__confirmar" role="alertdialog" aria-label="Confirmar importación">
              <p>Esto reemplaza el progreso de este equipo por el respaldo del {pendiente.fecha}.</p>
              <div className="progreso__acciones">
                <button type="button" className="progreso__btn progreso__btn--secundario" onClick={() => setPendiente(null)}>
                  Cancelar
                </button>
                <button type="button" className="progreso__btn progreso__btn--primario" onClick={confirmarImportacion}>
                  Reemplazar mi progreso
                </button>
              </div>
            </div>
          )}
          <p role="status" className="progreso__mensaje">{mensaje}</p>
        </section>
      </main>
    </>
  );
}