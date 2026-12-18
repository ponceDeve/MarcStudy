// Lógica del modo dueto: crear/unirse a salas, progreso y resultado.
// Las preguntas no viajan por la red: ambos cargan el mismo tema desde su app.
import {
  ref, set, get, update, onValue, serverTimestamp,
} from "firebase/database";
import { db, asegurarSesion } from "./firebase";

const ALFABETO = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"; // sin I, L, O, 0, 1
const CUENTA_REGRESIVA_MS = 3000;
export const COLOR_CREADOR = "naranja";
export const COLOR_INVITADO = "morado";

// Ajuste entre el reloj del celular y el del servidor de Firebase.
let offsetServidor = 0;
onValue(ref(db, ".info/serverTimeOffset"), (snap) => {
  offsetServidor = snap.val() || 0;
});
export function ahoraServidor() {
  return Date.now() + offsetServidor;
}

function generarCodigo() {
  let c = "";
  for (let i = 0; i < 6; i++) {
    c += ALFABETO[Math.floor(Math.random() * ALFABETO.length)];
  }
  return c;
}

export async function uidActual() {
  return (await asegurarSesion()).uid;
}

// perfil = { nombre, foto } ; foto puede ser null (se usa el icono)
export async function crearSala({ curso, tema, archivo, totalPreguntas, perfil }) {
  const uid = await uidActual();
  let codigo = null;
  for (let intento = 0; intento < 5 && !codigo; intento++) {
    const candidato = generarCodigo();
    const snap = await get(ref(db, `salas/${candidato}`));
    if (!snap.exists()) codigo = candidato;
  }
  if (!codigo) throw new Error("No se pudo generar un código. Intenta de nuevo.");

  await set(ref(db, `salas/${codigo}`), {
    meta: {
      creador: uid,
      curso,
      tema,
      archivo,
      totalPreguntas,
      duracionMs: totalPreguntas * 60 * 1000,
      creadoEn: serverTimestamp(),
    },
    estado: "esperando",
    jugadores: {
      [uid]: { ...perfil, color: COLOR_CREADOR, progreso: 0, terminado: false },
    },
  });
  return codigo;
}

export async function unirseSala(codigo, { perfil }) {
  const uid = await uidActual();
  const snap = await get(ref(db, `salas/${codigo}`));
  if (!snap.exists()) throw new Error("No existe una sala con ese código.");
  const datos = snap.val();

  // Volver a entrar a una sala donde ya estabas
  if (datos.invitado === uid || datos.meta.creador === uid) return datos.meta;

  if (datos.invitado) throw new Error("La sala ya está llena.");
  if (datos.estado !== "esperando") throw new Error("La partida ya empezó.");

  await update(ref(db, `salas/${codigo}`), {
    invitado: uid,
    [`jugadores/${uid}`]: {
      ...perfil,
      color: COLOR_INVITADO,
      progreso: 0,
      terminado: false,
    },
  });
  return datos.meta;
}

// Escucha la sala completa (estado, jugadores, progreso). Devuelve función para dejar de escuchar.
export function escucharSala(codigo, cb) {
  return onValue(ref(db, `salas/${codigo}`), (snap) => cb(snap.val()));
}

// Solo lo llama el creador, cuando ya está el rival.
export async function iniciarPartida(codigo) {
  await update(ref(db, `salas/${codigo}`), {
    estado: "jugando",
    inicio: ahoraServidor() + CUENTA_REGRESIVA_MS,
  });
}

export async function actualizarProgreso(codigo, uid, progreso) {
  await update(ref(db, `salas/${codigo}/jugadores/${uid}`), { progreso });
}

// El resultado final va en el nodo del jugador (la sala ya se puede leer).
// La copia en "respuestas" queda como respaldo.
export async function enviarMiResultado(codigo, { aciertos, total }) {
  const uid = await uidActual();
  const final = { aciertos, total, terminadoEn: ahoraServidor() };
  await set(ref(db, `respuestas/${codigo}/${uid}`), final).catch(() => {});

  const nodo = ref(db, `salas/${codigo}/jugadores/${uid}`);
  try {
    await update(nodo, { terminado: true, progreso: total, ...final });
  } catch {
    // Si las reglas no aceptan los campos extra, al menos se marca como terminado
    await update(nodo, { terminado: true, progreso: total });
  }
}

// Lee el resultado de un jugador. Solo se puede leer el propio, o cualquiera si la partida terminó.
export async function leerResultado(codigo, uid) {
  const snap = await get(ref(db, `respuestas/${codigo}/${uid}`));
  return snap.exists() ? snap.val() : null;
}

// Cierra la partida. Si alguien sale, se pasa abandono con su uid.
export async function terminarPartida(codigo, { abandonoDe = null } = {}) {
  const cambios = { estado: "terminada" };
  if (abandonoDe) cambios.abandono = abandonoDe;
  await update(ref(db, `salas/${codigo}`), cambios);
}

// Devuelve el uid del ganador, o null si hay empate total.
// Regla: más aciertos; si empatan, el que terminó antes.
export function calcularGanador(sala, resultados) {
  const { creador } = sala.meta;
  const invitado = sala.invitado;
  if (sala.abandono) return sala.abandono === creador ? invitado : creador;

  const uids = [creador, invitado].filter(Boolean);
  const orden = uids
    .map((uid) => ({
      uid,
      aciertos: resultados[uid]?.aciertos ?? 0,
      terminadoEn: resultados[uid]?.terminadoEn ?? Infinity,
    }))
    .sort((a, b) => b.aciertos - a.aciertos || a.terminadoEn - b.terminadoEn);

  const [primero, segundo] = orden;
  if (segundo && primero.aciertos === segundo.aciertos && primero.terminadoEn === segundo.terminadoEn) {
    return null;
  }
  return primero.uid;
}

// Tiempo límite de la partida, calculado con la hora del servidor.
export function tiempoRestanteMs(sala) {
  if (!sala?.inicio) return null;
  return sala.inicio + sala.meta.duracionMs - ahoraServidor();
}
