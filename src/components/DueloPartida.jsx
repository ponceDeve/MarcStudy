import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import AvisoDescarga from "./AvisoDescarga";
import QuestionCard from "../pages/MiEstudio/QuestionCard";
import {
  actualizarProgreso,
  ahoraServidor,
  calcularGanador,
  enviarMiResultado,
  leerResultado,
  terminarPartida,
} from "../lib/duelo";
import { resolverFoto } from "../lib/avatares";

const TOTAL_PREGUNTAS = 20;

function formatear(ms) {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}

// Mismas preguntas que el modo Solo: el bloque "ejercicios" del tema, en su orden.
async function cargarPreguntas(archivo) {
  const res = await fetch(import.meta.env.BASE_URL + archivo);
  if (!res.ok) throw new Error("No se pudo cargar el tema.");
  const data = await res.json();
  return (Array.isArray(data.ejercicios) ? data.ejercicios : [])
    .filter((p) => p && p.tipo)
    .slice(0, TOTAL_PREGUNTAS);
}

function Perfil({ jugador, color, progreso, total }) {
  const foto = jugador?.foto ? resolverFoto(jugador.foto) : null;
  return (
    <div className={`duelo-hud__jugador duelo-hud__jugador--${color}`}>
      <div className="duelo-avatar">
        {foto ? (
          <img src={foto} alt="" />
        ) : (
          <i className="fa-solid fa-user" />
        )}
      </div>
      <div className="duelo-hud__datos">
        <span className="duelo-perfil__nombre">{jugador?.nombre || "—"}</span>
        <span className="duelo-hud__contador">
          {progreso}/{total}
        </span>
      </div>
    </div>
  );
}

export default function DueloPartida({ codigo, sala, uid, onCerrar }) {
  const uidCreador = sala.meta.creador;
  const uidInvitado = sala.invitado || null;
  const uidRival = uid === uidCreador ? uidInvitado : uidCreador;

  const [preguntas, setPreguntas] = useState(null);
  const [error, setError] = useState("");
  const [indice, setIndice] = useState(0);
  const [respuestas, setRespuestas] = useState({}); // { [indice]: { correcto: bool } }
  const [ahora, setAhora] = useState(() => ahoraServidor());
  const [miParteEnviada, setMiParteEnviada] = useState(false);
  const [resultados, setResultados] = useState(null);
  const [reintentos, setReintentos] = useState(0);
  const [confirmando, setConfirmando] = useState(false);
  const enviando = useRef(false);
  const cerrando = useRef(false);

  useEffect(() => {
    let vivo = true;
    cargarPreguntas(sala.meta.archivo)
      .then((p) => {
        if (vivo) setPreguntas(p);
      })
      .catch((e) => {
        if (vivo) setError(e.message);
      });
    return () => {
      vivo = false;
    };
  }, [sala.meta.archivo]);

  useEffect(() => {
    const id = setInterval(() => setAhora(ahoraServidor()), 250);
    return () => clearInterval(id);
  }, []);

  const total = preguntas?.length || 0;
  const contestadas = Object.keys(respuestas).length;
  const aciertos = Object.values(respuestas).filter((r) => r.correcto).length;

  // Solo se envía cuántas lleva, nunca si acertó
  useEffect(() => {
    if (!preguntas || sala.estado !== "jugando") return;
    actualizarProgreso(codigo, uid, contestadas).catch(() => {});
  }, [contestadas, preguntas, codigo, uid, sala.estado]);

  const enCuenta = sala.inicio ? sala.inicio - ahora : 0;
  const restante = sala.inicio
    ? sala.inicio + sala.meta.duracionMs - ahora
    : null;

  async function entregar() {
    if (enviando.current || !preguntas) return;
    enviando.current = true;
    try {
      await enviarMiResultado(codigo, { aciertos, total });
      setMiParteEnviada(true);
    } catch (e) {
      enviando.current = false;
      setError(e.message);
    }
  }

  // Se cierra la partida cuando se acaba el tiempo o cuando ambos terminaron
  useEffect(() => {
    if (sala.estado !== "jugando" || enCuenta > 0 || cerrando.current) return;
    const tiempoAgotado = restante !== null && restante <= 0;
    const ambosTerminaron = !!(
      uidInvitado &&
      sala.jugadores?.[uidCreador]?.terminado &&
      sala.jugadores?.[uidInvitado]?.terminado
    );
    if (!tiempoAgotado && !ambosTerminaron) return;
    cerrando.current = true;
    (async () => {
      if (tiempoAgotado) await entregar();
      await terminarPartida(codigo).catch(() => {});
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sala, restante, enCuenta]);

  // Partida cerrada: enviar lo mío si falta y juntar ambos resultados.
  // Si el del rival aún no llega, reintenta unos segundos.
  useEffect(() => {
    if (sala.estado !== "terminada" || resultados) return;
    if (!enviando.current) entregar();

    let vivo = true;
    const espera = setTimeout(async () => {
      const ids = [uidCreador, uidInvitado].filter(Boolean);
      const pares = await Promise.all(
        ids.map(async (id) => {
          const j = sala.jugadores?.[id];
          if (typeof j?.aciertos === "number") return [id, j];
          return [id, await leerResultado(codigo, id).catch(() => null)];
        })
      );
      if (!vivo) return;
      const mapa = Object.fromEntries(pares);
      const falta = !sala.abandono && ids.some((id) => !mapa[id]);
      if (falta && reintentos < 8) {
        setReintentos((r) => r + 1);
        return;
      }
      setResultados({ mapa, falta, ganador: calcularGanador(sala, mapa) });
    }, reintentos ? 1500 : 300);

    return () => {
      vivo = false;
      clearTimeout(espera);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sala, resultados, reintentos]);

  async function salir() {
    try {
      await terminarPartida(codigo, { abandonoDe: uid });
    } catch {
      /* ya estaba cerrada */
    }
  }

  // QuestionCard avisa si acertó. Se puede cambiar la respuesta volviendo a la pregunta.
  function alResponder(correcto) {
    if (miParteEnviada) return;
    setRespuestas((prev) => ({ ...prev, [indice]: { correcto: !!correcto } }));
  }

  let contenido;

  if (error && sala.estado !== "terminada") {
    contenido = (
      <>
        <p className="duelo-error">{error}</p>
        <button type="button" className="duelo-btn" onClick={onCerrar}>Cerrar</button>
      </>
    );
  } else if (sala.estado === "terminada") {
    const miRes = resultados?.mapa?.[uid];
    const rivalRes = uidRival ? resultados?.mapa?.[uidRival] : null;
    const ganador = resultados?.ganador;
    let titulo = "Calculando…";
    if (resultados) {
      if (sala.abandono) {
        titulo = sala.abandono === uid ? "Saliste de la partida" : "Tu rival salió. ¡Ganaste!";
      } else if (resultados.falta) {
        titulo = "No llegaron todos los resultados";
      } else if (ganador === null) {
        titulo = "Empate";
      } else {
        titulo = ganador === uid ? "¡Ganaste!" : "Perdiste";
      }
    }
    const envio = (r) =>
      r?.terminadoEn && sala.inicio ? formatear(r.terminadoEn - sala.inicio) : "—";
    contenido = (
      <div className="duelo-resultado">
        <h2 className="duelo-titulo">{titulo}</h2>
        <div className="duelo-resultado__filas">
          <div className="duelo-resultado__fila duelo-perfil--naranja">
            <span className="duelo-perfil__nombre">{sala.jugadores?.[uidCreador]?.nombre || "—"}</span>
            <strong>{(uid === uidCreador ? miRes : rivalRes)?.aciertos ?? "—"} aciertos</strong>
            <small>Envió a los {envio(uid === uidCreador ? miRes : rivalRes)}</small>
          </div>
          <div className="duelo-resultado__fila duelo-perfil--morado">
            <span className="duelo-perfil__nombre">
              {uidInvitado ? sala.jugadores?.[uidInvitado]?.nombre || "—" : "—"}
            </span>
            <strong>{(uid === uidCreador ? rivalRes : miRes)?.aciertos ?? "—"} aciertos</strong>
            <small>Envió a los {envio(uid === uidCreador ? rivalRes : miRes)}</small>
          </div>
        </div>
        <AvisoDescarga />
        <button type="button" className="duelo-btn duelo-btn--primary" onClick={onCerrar}>
          Cerrar
        </button>
      </div>
    );
  } else if (!preguntas) {
    contenido = <p className="duelo-partida__espera">Cargando preguntas…</p>;
  } else if (enCuenta > 0) {
    contenido = (
      <>
        <p className="duelo-partida__espera">La partida empieza en</p>
        <div className="duelo-partida__cuenta">{Math.ceil(enCuenta / 1000)}</div>
      </>
    );
  } else {
    const pregunta = preguntas[indice];
    const pCreador = sala.jugadores?.[uidCreador];
    const pInvitado = uidInvitado ? sala.jugadores?.[uidInvitado] : null;
    const esUltima = indice === total - 1;
    contenido = (
      <>
        <div className="hud duelo-hud">
          <Perfil jugador={pCreador} color="naranja" progreso={pCreador?.progreso ?? 0} total={total} />
          <Perfil jugador={pInvitado} color="morado" progreso={pInvitado?.progreso ?? 0} total={total} />
        </div>
        <div className="duelo-partida__tiempo">Tiempo: {formatear(restante ?? 0)}</div>
        <div className="duelo-partida__cuerpo">
          <QuestionCard key={indice} pregunta={pregunta} onRespondido={alResponder} ocultarResultado />
          {respuestas[indice] && !miParteEnviada && (
            <p className="duelo-partida__espera">Respuesta guardada. Puedes cambiarla volviendo a esta pregunta.</p>
          )}
        </div>
        {!miParteEnviada && (
          <div className="duelo-partida__numeros">
            {preguntas.map((_, i) => (
              <button
                key={i}
                type="button"
                className={`duelo-partida__numero${respuestas[i] ? " is-respondida" : ""}${i === indice ? " is-actual" : ""}`}
                aria-label={`Pregunta ${i + 1}${respuestas[i] ? ", respondida" : ", sin responder"}`}
                onClick={() => {
                  setIndice(i);
                  setConfirmando(false);
                }}
              >
                {i + 1}
              </button>
            ))}
          </div>
        )}
        {miParteEnviada ? (
          <p className="duelo-partida__espera">Enviaste tus respuestas. Esperando a tu rival…</p>
        ) : confirmando ? (
          <div className="duelo-partida__confirmar">
            <p className="duelo-partida__espera">
              {contestadas < total
                ? `Te faltan ${total - contestadas} preguntas sin responder.`
                : "Respondiste todas."}{" "}
              Después de enviar ya no podrás cambiar nada.
            </p>
            <div className="duelo-partida__nav">
              <button type="button" className="duelo-btn duelo-btn--destacado" onClick={() => setConfirmando(false)}>
                Seguir revisando
              </button>
              <button type="button" className="duelo-btn duelo-btn--primary" onClick={entregar}>
                Enviar
              </button>
            </div>
          </div>
        ) : (
          <div className="duelo-partida__nav">
            <button
              type="button"
              className="duelo-btn duelo-btn--destacado"
              onClick={() => setIndice((i) => i - 1)}
              disabled={indice === 0}
            >
              Anterior
            </button>
            {esUltima ? (
              <button type="button" className="duelo-btn duelo-btn--primary" onClick={() => setConfirmando(true)}>
                Terminar
              </button>
            ) : (
              <button type="button" className="duelo-btn duelo-btn--destacado" onClick={() => setIndice((i) => i + 1)}>
                Siguiente
              </button>
            )}
          </div>
        )}
        {error && <p className="duelo-error">{error}</p>}
        <button type="button" className="duelo-btn duelo-btn--volver duelo-partida__salir" onClick={salir}>
          Salir de la sala
        </button>
      </>
    );
  }

  return createPortal(
    <div className="duelo-overlay">
      <div className="duelo-partida">{contenido}</div>
    </div>,
    document.body
  );
}