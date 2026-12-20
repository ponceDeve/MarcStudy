import { useRef, useState } from "react";
import Modal from "./Modal";
import {
  MAX_PISTAS_GUARDADAS,
  MAX_BYTES_GUARDADAS,
  MAX_SEGUNDOS,
  elegirPista,
  alternarMusica,
  cerrarListaMusica,
  useListaMusica,
  useMusicaFondo,
  useMensajeMusica,
  mostrarMensaje,
  cerrarMensaje,
  guardarPropia,
  borrarPropia,
  usarTemporal,
  leerDuracion,
  resumenGuardadas,
} from "../lib/musicaFondo";

const MB = (bytes) => (bytes / (1024 * 1024)).toFixed(1);
const nombreDe = (file) => file.name.replace(/\.mp3$/i, "").slice(0, 40);
const MSG_ARCHIVO = "No se pudo leer ese archivo. Prueba con un MP3.";

// Lista de música de fondo. Se monta una sola vez (en AvisoAppGlobal).
export default function MusicaModal() {
  const abierta = useListaMusica();
  const { musicaOn, pistaActiva, pistas } = useMusicaFondo();
  const mensaje = useMensajeMusica();
  const [pendiente, setPendiente] = useState(null); // { file, nombre }
  const [ocupado, setOcupado] = useState(false);
  const inputRef = useRef(null);

  const { cantidad, bytes } = resumenGuardadas();
  const fijas = pistas.filter((p) => !p.propia);
  const guardadasLista = pistas.filter((p) => p.propia && !p.temporal);
  const temporal = pistas.find((p) => p.temporal);

  async function alElegirArchivo(e) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!/\.mp3$/i.test(file.name) && file.type !== "audio/mpeg") {
      mostrarMensaje("error", MSG_ARCHIVO);
      return;
    }
    let duracion;
    try {
      duracion = await leerDuracion(file);
    } catch {
      mostrarMensaje("error", MSG_ARCHIVO);
      return;
    }
    if (duracion > MAX_SEGUNDOS) {
      mostrarMensaje("error", "Esa pista dura más de 3 minutos. Elige una más corta.");
      return;
    }
    setPendiente({ file, nombre: nombreDe(file) });
  }

  function usarAhora() {
    usarTemporal(pendiente.file, pendiente.nombre);
    setPendiente(null);
  }

  async function guardarAhora() {
    const { file, nombre } = pendiente;
    if (cantidad >= MAX_PISTAS_GUARDADAS) {
      setPendiente(null);
      mostrarMensaje("error", `Tienes ${MAX_PISTAS_GUARDADAS} pistas guardadas. Borra una para agregar otra.`);
      return;
    }
    const total = bytes + file.size;
    if (total > MAX_BYTES_GUARDADAS) {
      setPendiente(null);
      mostrarMensaje(
        "error",
        `No hay espacio. Libera ${MB(total - MAX_BYTES_GUARDADAS)} MB para guardar esta pista.`
      );
      return;
    }
    setOcupado(true);
    try {
      await guardarPropia(file, nombre);
      setPendiente(null);
      mostrarMensaje("ok", "Música agregada");
    } catch {
      mostrarMensaje("error", "No se pudo guardar la pista. Inténtalo de nuevo.");
    } finally {
      setOcupado(false);
    }
  }

  async function borrar(id) {
    try {
      await borrarPropia(id);
      mostrarMensaje("ok", "Pista borrada");
    } catch {
      mostrarMensaje("error", "No se pudo borrar la pista.");
    }
  }

  const claseBoton = (p) => `duelo-btn${musicaOn && p.id === pistaActiva ? " duelo-btn--primary" : ""}`;

  return (
    <Modal
      open={abierta}
      onClose={() => {
        setPendiente(null);
        cerrarListaMusica();
      }}
    >
      <div className="duelo-modal">
        <h3 className="duelo-titulo">Música de estudio</h3>
        <p className="duelo-ayuda">Elige una pista. Suena en bucle mientras estudias.</p>

        {mensaje && (
          <div className="duelo-opciones">
            <p
              className="duelo-ayuda"
              style={{ color: mensaje.tipo === "error" ? "var(--danger)" : "var(--success)" }}
            >
              {mensaje.texto}
            </p>
            {mensaje.tipo === "error" && (
              <button type="button" className="duelo-btn duelo-btn--volver" onClick={cerrarMensaje}>
                Entendido
              </button>
            )}
          </div>
        )}

        <div className="duelo-opciones">
          {fijas.map((p) => (
            <button key={p.id} type="button" className={claseBoton(p)} onClick={() => elegirPista(p.id)}>
              {p.nombre}
            </button>
          ))}

          {guardadasLista.map((p) => (
            <div key={p.id} style={{ display: "flex", gap: "var(--space-2)" }}>
              <button
                type="button"
                className={claseBoton(p)}
                style={{ flex: 1 }}
                onClick={() => elegirPista(p.id)}
              >
                {p.nombre}
              </button>
              <button type="button" className="duelo-btn duelo-btn--volver" onClick={() => borrar(p.id)}>
                Borrar
              </button>
            </div>
          ))}

          {temporal && (
            <button type="button" className={claseBoton(temporal)} onClick={() => elegirPista(temporal.id)}>
              {temporal.nombre} (solo ahora)
            </button>
          )}
        </div>

        {pendiente ? (
          <div className="duelo-opciones">
            <p className="duelo-ayuda">¿Cómo quieres usar “{pendiente.nombre}”?</p>
            <button type="button" className="duelo-btn" onClick={usarAhora}>
              Usar solo ahora
            </button>
            <button
              type="button"
              className="duelo-btn duelo-btn--primary"
              onClick={guardarAhora}
              disabled={ocupado}
            >
              Guardar en este dispositivo
            </button>
            <button type="button" className="duelo-btn duelo-btn--volver" onClick={() => setPendiente(null)}>
              Cancelar
            </button>
          </div>
        ) : (
          <div className="duelo-opciones">
            <button type="button" className="duelo-btn" onClick={() => inputRef.current?.click()}>
              Agregar mi música
            </button>
            {musicaOn && (
              <button type="button" className="duelo-btn duelo-btn--volver" onClick={alternarMusica}>
                Silenciar
              </button>
            )}
          </div>
        )}

        <p className="duelo-ayuda">
          Guardadas: {cantidad} de {MAX_PISTAS_GUARDADAS} · {MB(bytes)} MB de {MB(MAX_BYTES_GUARDADAS)} MB
        </p>

        <input
          ref={inputRef}
          type="file"
          accept="audio/mpeg,.mp3"
          onChange={alElegirArchivo}
          hidden
        />
      </div>
    </Modal>
  );
}
