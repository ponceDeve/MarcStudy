// Genera los mp3 de los videos promocionales con Fish Audio.
// Usa las mismas variables que generar_audios.mjs: FISH_API_KEY y FISH_VOICE_ID.
import { writeFile, mkdir } from "node:fs/promises";

const TEXTOS = {
  "completo-01": "¿Quieres estudiar de forma ordenada y no sabes por dónde empezar?",
  "completo-02": "Con MarcStudy tienes los cursos organizados en Letras, Ciencias y Matemática.",
  "completo-03": "Entra a un curso y mira todos sus temas, para avanzar paso a paso.",
  "completo-04": "Elige un tema y repasa la teoría con calma.",
  "completo-05": "Después, pon a prueba lo aprendido con los ejercicios.",
  "completo-06": "Cuando quieras medirte, haz un simulacro y revisa tus resultados.",
  "completo-07": "En Repaso vuelves a lo que ya estudiaste, para no olvidarlo.",
  "completo-08": "Usa el Pomodoro para concentrarte y organizar tus descansos.",
  "completo-09": "También puedes practicar inglés, nivel por nivel.",
  "completo-10": "Y si quieres un reto, compite con un amigo en un duelo.",
  "completo-11": "Descarga MarcStudy en la Microsoft Store y empieza hoy.",
};

const { FISH_API_KEY, FISH_VOICE_ID, FISH_MODEL = "s2-pro" } = process.env;
if (!FISH_API_KEY) {
  console.error("Falta la variable FISH_API_KEY.");
  process.exit(1);
}

await mkdir("audios_video", { recursive: true });

for (const [nombre, texto] of Object.entries(TEXTOS)) {
  const res = await fetch("https://api.fish.audio/v1/tts", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${FISH_API_KEY}`,
      "Content-Type": "application/json",
      model: FISH_MODEL,
    },
    body: JSON.stringify({ text: texto, format: "mp3", reference_id: FISH_VOICE_ID || undefined }),
  });
  if (!res.ok) {
    console.error(`✘ ${nombre}: HTTP ${res.status} ${(await res.text()).slice(0, 200)}`);
    continue;
  }
  await writeFile(`audios_video/${nombre}.mp3`, Buffer.from(await res.arrayBuffer()));
  console.log(`✔ audios_video/${nombre}.mp3`);
}