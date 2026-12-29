// Genera los mp3 del tutorial del búho con la API de Fish Audio.
// Lee los textos de src/data/tutoriales.js y guarda cada audio en
// public/sonidos/tutorial/<audio>.mp3 (solo los pasos que tienen el campo `audio`).
//
// PREPARACIÓN
//   1. Crea una API key en https://fish.audio/app/api-keys
//   2. Elige la voz en la web de Fish Audio y copia su ID (el código largo de la URL de la voz).
//
// USO (PowerShell en Windows)
//   $env:FISH_API_KEY="tu_clave"; $env:FISH_VOICE_ID="id_de_la_voz"
//   node generar_audios.mjs --lista          # solo muestra qué se generaría (no gasta nada)
//   node generar_audios.mjs                  # genera los que faltan
//   node generar_audios.mjs --solo=inicio-01,teoria-03   # solo esos
//   node generar_audios.mjs --tutorial=teoria            # solo un tutorial
//   node generar_audios.mjs --forzar         # regraba también los que ya existen
//
// Opcional: $env:FISH_MODEL="s2-pro" (modelo; ese es el valor por defecto)

import { readFile, writeFile, mkdir, access } from "node:fs/promises";
import { fileURLToPath, pathToFileURL } from "node:url";
import { tmpdir } from "node:os";
import path from "node:path";

const RAIZ = path.dirname(fileURLToPath(import.meta.url));
const ORIGEN = path.join(RAIZ, "src", "data", "tutoriales.js");
const SALIDA = path.join(RAIZ, "public", "sonidos", "tutorial");

const API_KEY = process.env.FISH_API_KEY;
const VOZ = process.env.FISH_VOICE_ID;
const MODELO = process.env.FISH_MODEL || "s2-pro";
const ENDPOINT = "https://api.fish.audio/v1/tts";

const args = process.argv.slice(2);
const soloLista = args.includes("--lista");
const forzar = args.includes("--forzar");
const valor = (nombre) => {
  const a = args.find((x) => x.startsWith(`--${nombre}=`));
  return a ? a.slice(nombre.length + 3) : null;
};
const filtroNombres = valor("solo")?.split(",").map((s) => s.trim()).filter(Boolean);
const filtroTutorial = valor("tutorial");

const existe = (p) => access(p).then(() => true, () => false);
const dormir = (ms) => new Promise((r) => setTimeout(r, ms));

// Importa tutoriales.js sin depender de "type": "module" ni de Vite.
async function cargarTutoriales() {
  const codigo = await readFile(ORIGEN, "utf8");
  const tmp = path.join(tmpdir(), `tutoriales-${Date.now()}.mjs`);
  await writeFile(tmp, codigo, "utf8");
  const mod = await import(pathToFileURL(tmp).href);
  return mod.TUTORIALES;
}

async function sintetizar(texto) {
  const cuerpo = { text: texto, format: "mp3" };
  if (VOZ) cuerpo.reference_id = VOZ;

  for (let intento = 1; intento <= 4; intento++) {
    const res = await fetch(ENDPOINT, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${API_KEY}`,
        "Content-Type": "application/json",
        model: MODELO,
      },
      body: JSON.stringify(cuerpo),
    });
    if (res.ok) return Buffer.from(await res.arrayBuffer());

    const detalle = (await res.text()).slice(0, 300);
    const reintentable = res.status === 429 || res.status >= 500;
    if (!reintentable || intento === 4) {
      throw new Error(`HTTP ${res.status}: ${detalle}`);
    }
    await dormir(2000 * intento);
  }
}

async function main() {
  const TUTORIALES = await cargarTutoriales();

  const pendientes = [];
  for (const [clave, tut] of Object.entries(TUTORIALES)) {
    if (filtroTutorial && clave !== filtroTutorial) continue;
    for (const paso of tut.pasos) {
      if (!paso.audio) continue;
      if (filtroNombres && !filtroNombres.includes(paso.audio)) continue;
      const archivo = path.join(SALIDA, `${paso.audio}.mp3`);
      const yaEsta = await existe(archivo);
      if (yaEsta && !forzar && !filtroNombres) continue;
      pendientes.push({ clave, nombre: paso.audio, texto: paso.texto, archivo, yaEsta });
    }
  }

  console.log(`${pendientes.length} audio(s) por generar.`);
  for (const p of pendientes) {
    console.log(`  ${p.nombre}${p.yaEsta ? " (regraba)" : ""}: ${p.texto}`);
  }
  if (soloLista || pendientes.length === 0) return;

  if (!API_KEY) {
    console.error("\nFalta la variable FISH_API_KEY. Mira las instrucciones al inicio del archivo.");
    process.exit(1);
  }
  if (!VOZ) {
    console.warn("\nAviso: no definiste FISH_VOICE_ID, se usará la voz por defecto.");
  }

  await mkdir(SALIDA, { recursive: true });
  let ok = 0;
  const fallos = [];
  for (const p of pendientes) {
    try {
      const mp3 = await sintetizar(p.texto);
      await writeFile(p.archivo, mp3);
      ok++;
      console.log(`✔ ${p.nombre}.mp3`);
    } catch (e) {
      fallos.push(p.nombre);
      console.error(`✘ ${p.nombre}: ${e.message}`);
    }
    await dormir(400); // pausa corta para no pasarse del límite de la API
  }

  console.log(`\nListo: ${ok} generado(s), ${fallos.length} con error.`);
  if (fallos.length) console.log(`Reintenta solo esos: --solo=${fallos.join(",")}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
