import { useRef, useState } from "react";
import { Capacitor } from "@capacitor/core";
import AppHeader from "../../components/AppHeader";
import { GraficoCursos, GraficoPuntajes } from "../../components/GraficosProgreso";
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

function Dato({ icono, valor, nombre }) {
  return (
    <li className="progreso__dato">
      <i className={`fa-solid ${icono}`} aria-hidden="true" />
      <div>
        <strong>{valor}</strong>
        <span>{nombre}</span>
      </div>
    </li>
  );
}

export default function ProgresoPage() {
  const [e] = useState(calcularEstadisticas);
  const [simulacros] = useState(leerHistorial);
  const [ajustes, setAjustes] = useState(leerRecordatorios);
  const [pendiente, setPendiente] = useState(null);
  const [mensaje, setMensaje] = useState("");
  const inputRef = useRef(null);

  const esApk = Capacitor.isNativePlatform();
  const maximo = Math.max(1, ...e.semana.map((d) => d.minutos));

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
        <h1 className="progreso__subtitulo">Mi progreso</h1>

        <section className="progreso__panel">
          <h2>Estadísticas de estudio</h2>
          <ul className="progreso__datos">
            <Dato icono="fa-hourglass-half" valor={formatearMinutos(e.hoy)} nombre="Hoy" />
            <Dato icono="fa-fire" valor={e.racha} nombre={e.racha === 1 ? "Día seguido" : "Días seguidos"} />
            <Dato icono="fa-circle-check" valor={e.temas} nombre="Temas completados" />
            <Dato icono="fa-rotate-left" valor={e.repasosHechos} nombre="Repasos hechos" />
            <Dato icono="fa-calendar-check" valor={e.repasosPendientes} nombre="Repasos pendientes" />
            <Dato
              icono="fa-trophy"
             
              valor={e.mejorPuntaje === null ? "—" : e.mejorPuntaje.toFixed(2)}
              nombre={`Mejor de ${e.simulacros} simulacros`}
            />
          </ul>

          <div className="progreso__bloque">
            <h3>Temas completados por curso</h3>
            <GraficoCursos porCurso={e.porCurso} />
          </div>

          <div className="progreso__bloque">
            <h3>Evolución de puntajes</h3>
            <GraficoPuntajes simulacros={simulacros} />
          </div>
        </section>

        <section className="progreso__panel">
          <h2>Últimos 7 días: {formatearMinutos(e.totalSemana)}</h2>
          <ol className="progreso__semana">
            {e.semana.map((d) => (
              <li key={d.fecha} aria-label={`${d.dia}: ${formatearMinutos(d.minutos)}`}>
                <span className="progreso__minutos">{d.minutos || ""}</span>
                <span className="progreso__barra">
                  <span style={{ height: `${(d.minutos / maximo) * 100}%` }} />
                </span>
                <span>{d.dia}</span>
              </li>
            ))}
          </ol>
          <p className="progreso__nota">
            En total: {formatearMinutos(e.total)}. Solo suma el tiempo de pomodoros terminados, sin
            los descansos. Entrar a la app o abrir temas no suma minutos.
          </p>
        </section>

        <section className="progreso__panel">
          <h2>Recordatorios de repaso</h2>
          {(
            <>
              <label className="progreso__interruptor">
                <input
                  type="checkbox"
                  checked={ajustes.activo}
                  onChange={(ev) => cambiarAjustes({ ...ajustes, activo: ev.target.checked })}
                />
                Avisarme cuando tenga repasos pendientes
              </label>
              {ajustes.activo && (
                <>
                  <p className="progreso__nota">Elige hasta {MAX_HORAS} horas.</p>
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
                  <p className="progreso__nota">
                    {esApk
                      ? "Los avisos quedan programados para los próximos 7 días al salir de la app."
                      : "Los avisos llegan a esas horas mientras MarcStudy esté abierta."}
                  </p>
                </>
              )}
            </>
          )}
        </section>

        <section className="progreso__panel">
          <h2>Exporta tu progreso</h2>
          <p className="progreso__nota">
            Crea un archivo .html con gráficos que se abre en cualquier navegador y que también puedes importar en otro equipo. La licencia no se copia.
          </p>
          <div className="progreso__acciones">
            <button type="button" className="progreso__btn progreso__btn--primario" onClick={exportar}>
              <i className="fa-solid fa-file-export" aria-hidden="true" /> Exportar
            </button>
            <button type="button" className="progreso__btn" onClick={() => inputRef.current.click()}>
              <i className="fa-solid fa-file-import" aria-hidden="true" /> Importar
            </button>
          </div>
          <input ref={inputRef} type="file" accept=".html,.json,text/html,application/json" hidden onChange={elegirArchivo} />

          {pendiente && (
            <div className="progreso__confirmar" role="alertdialog" aria-label="Confirmar importación">
              <p>
                Esto reemplaza el progreso de este equipo por el respaldo del {pendiente.fecha}.
              </p>
              <div className="progreso__acciones">
                <button type="button" className="progreso__btn" onClick={() => setPendiente(null)}>
                  Cancelar
                </button>
                <button type="button" className="progreso__btn progreso__btn--primario" onClick={confirmarImportacion}>
                  Reemplazar mi progreso
                </button>
              </div>
            </div>
          )}
          <p role="status">{mensaje}</p>
        </section>
      </main>
    </>
  );
}
