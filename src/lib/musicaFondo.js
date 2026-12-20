import { useSyncExternalStore } from "react";
import { APP_PAGO } from "./plataforma";
import { puedeUsarFuncion } from "./limitesWeb";

// Límites de la música propia (cámbialos aquí).
export const MAX_PISTAS_GUARDADAS = 3;
export const MAX_BYTES_GUARDADAS = 20 * 1024 * 1024; // 20 MB en total
export const MAX_SEGUNDOS = 180; // 3 minutos

// Pistas fijas: public/sonidos/concentracion/musi-stud-01.mp3 ... 05.mp3
export const PISTAS = [1, 2, 3, 4, 5].map((n) => {
  const id = `musi-stud-${String(n).padStart(2, "0")}`;
  return {
    id,
    nombre: `Música ${String(n).padStart(2, "0")}`,
    src: `${import.meta.env.BASE_URL}sonidos/concentracion/${id}.mp3`,
  };
});

const CLAVE_PISTA = "marcstudy_musica_pista";
const BD = "marcstudy_musica";
const TIENDA = "pistas";

// Vive fuera de React, así que sigue sonando al cambiar de página.
let audio = null;
let encendida = false;
let listaAbierta = false;
let pistaId = leerPistaGuardada();
let guardadas = []; // { id, nombre, blob, bytes } (en IndexedDB)
let temporal = null; // pista "solo ahora" (solo en memoria)
let urlActual = null; // object URL de la pista propia que suena
let mensaje = null; // { tipo: "ok" | "error", texto }
let timerMensaje = null;
let version = 0; // cambia en cada cambio, para que React se vuelva a dibujar
const oyentes = new Set();

function leerPistaGuardada() {
  try {
    const v = localStorage.getItem(CLAVE_PISTA);
    // Versiones anteriores guardaban el número de la pista (0 a 4).
    if (v && /^\d+$/.test(v)) return PISTAS[Number(v)]?.id || PISTAS[0].id;
    return v || PISTAS[0].id;
  } catch {
    return PISTAS[0].id;
  }
}

function avisar() {
  version++;
  oyentes.forEach((fn) => fn());
}

function suscribir(fn) {
  oyentes.add(fn);
  return () => oyentes.delete(fn);
}

// ───────────── IndexedDB (pistas propias guardadas) ─────────────
function abrirBD() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(BD, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(TIENDA, { keyPath: "id" });
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function operar(modo, fn) {
  const db = await abrirBD();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(TIENDA, modo);
    const r = fn(tx.objectStore(TIENDA));
    tx.oncomplete = () => {
      db.close();
      resolve(r?.result);
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error);
    };
  });
}

export async function cargarGuardadas() {
  guardadas = (await operar("readonly", (s) => s.getAll())) || [];
  avisar();
}

export async function guardarPropia(file, nombre) {
  const id = `propia-${Date.now()}`;
  await operar("readwrite", (s) => s.put({ id, nombre, blob: file, bytes: file.size }));
  await cargarGuardadas();
  return id;
}

export async function borrarPropia(id) {
  await operar("readwrite", (s) => s.delete(id));
  if (pistaId === id) {
    pistaId = PISTAS[0].id;
    try {
      localStorage.setItem(CLAVE_PISTA, pistaId);
    } catch {
      /* sin almacenamiento */
    }
    if (encendida) reproducir();
  }
  await cargarGuardadas();
}

export function resumenGuardadas() {
  return {
    cantidad: guardadas.length,
    bytes: guardadas.reduce((s, p) => s + (p.bytes || 0), 0),
  };
}

// Mide la duración de un MP3 sin reproducirlo.
export function leerDuracion(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const a = new Audio();
    a.preload = "metadata";
    a.onloadedmetadata = () => {
      const d = a.duration;
      URL.revokeObjectURL(url);
      if (Number.isFinite(d)) resolve(d);
      else reject(new Error("duracion"));
    };
    a.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("archivo"));
    };
    a.src = url;
  });
}

// ───────────── Lista de pistas ─────────────
export function listaPistas() {
  return [
    ...PISTAS.map((p) => ({ ...p, propia: false })),
    ...guardadas.map((p) => ({ id: p.id, nombre: p.nombre, bytes: p.bytes, propia: true })),
    ...(temporal ? [{ id: temporal.id, nombre: temporal.nombre, propia: true, temporal: true }] : []),
  ];
}

function buscar(id) {
  if (temporal && id === temporal.id) return temporal;
  const fija = PISTAS.find((p) => p.id === id);
  if (fija) return fija;
  return guardadas.find((p) => p.id === id) || null;
}

function pistaActual() {
  return buscar(pistaId) || PISTAS[0];
}

// ───────────── Reproducción ─────────────
function obtenerAudio() {
  if (!audio) {
    audio = new Audio();
    audio.loop = true;
    audio.volume = 0.35;
  }
  const p = pistaActual();
  if (audio.dataset.id !== p.id) {
    audio.pause();
    if (urlActual) {
      URL.revokeObjectURL(urlActual);
      urlActual = null;
    }
    if (p.src) {
      audio.src = p.src;
    } else {
      urlActual = URL.createObjectURL(p.blob);
      audio.src = urlActual;
    }
    audio.dataset.id = p.id;
  }
  return audio;
}

function reproducir() {
  const r = obtenerAudio().play();
  if (r && typeof r.catch === "function") {
    r.catch(() => {
      encendida = false;
      avisar();
    });
  }
}

function activar(id) {
  pistaId = id;
  try {
    localStorage.setItem(CLAVE_PISTA, id);
  } catch {
    /* sin almacenamiento */
  }
  encendida = true;
  reproducir();
  avisar();
}

// Apagar y encender con la tecla M.
export function alternarMusica() {
  if (!APP_PAGO) return;
  if (!encendida && !puedeUsarFuncion("musica")) return;
  if (encendida) {
    obtenerAudio().pause();
    encendida = false;
    avisar();
  } else {
    activar(pistaId);
  }
}

// Elegir una pista de la lista (fija, guardada o "solo ahora").
export function elegirPista(id) {
  if (!APP_PAGO) return;
  if (!encendida && !puedeUsarFuncion("musica")) return;
  activar(id);
}

// Pista propia "solo ahora": no se guarda y reemplaza a la anterior.
export function usarTemporal(file, nombre) {
  if (!APP_PAGO) return;
  temporal = { id: `temporal-${Date.now()}`, nombre, blob: file, bytes: file.size };
  activar(temporal.id);
}

// ───────────── Listas y mensajes ─────────────
export function abrirListaMusica() {
  if (!APP_PAGO) return;
  if (!puedeUsarFuncion("musica")) return;
  listaAbierta = true;
  avisar();
}

export function cerrarListaMusica() {
  listaAbierta = false;
  avisar();
}

// Éxito: se cierra solo a los 2 segundos. Error: se queda hasta cerrarlo.
export function mostrarMensaje(tipo, texto) {
  clearTimeout(timerMensaje);
  mensaje = { tipo, texto };
  if (tipo === "ok") {
    timerMensaje = setTimeout(() => {
      mensaje = null;
      avisar();
    }, 2000);
  }
  avisar();
}

export function cerrarMensaje() {
  clearTimeout(timerMensaje);
  mensaje = null;
  avisar();
}

export function useMusicaFondo() {
  useSyncExternalStore(suscribir, () => version);
  return {
    musicaOn: encendida,
    pistaActiva: pistaActual().id,
    pistas: listaPistas(),
    alternarMusica,
    abrirListaMusica,
  };
}

export function useListaMusica() {
  useSyncExternalStore(suscribir, () => version);
  return listaAbierta;
}

export function useMensajeMusica() {
  useSyncExternalStore(suscribir, () => version);
  return mensaje;
}

// Carga las pistas guardadas al iniciar (solo en APK y EXE).
if (APP_PAGO) cargarGuardadas().catch(() => {});
