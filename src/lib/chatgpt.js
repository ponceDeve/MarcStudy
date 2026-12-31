// «Consultar con ChatGPT» desde el chat: arma el prompt, lo copia y abre
// ChatGPT. No usa ninguna API: el estudiante pega el texto y lo envía.

export const URL_CHATGPT = "https://chatgpt.com/";
export const ESPERA_ABRIR_MS = 1500;

export function construirPromptConsulta({ curso, tema, pregunta }) {
  return `Tengo una duda del curso de ${curso}, tema «${tema}».

${pregunta}

Explícamelo de forma sencilla y con un ejemplo.`;
}

// true si el texto quedó en el portapapeles.
export async function copiarAlPortapapeles(texto) {
  try {
    await navigator.clipboard.writeText(texto);
    return true;
  } catch (error) {
    console.error("No se pudo copiar el prompt:", error);
    return false;
  }
}

// Web: pestaña nueva. EXE: electron/main.cjs lo manda al navegador del
// sistema. APK: Capacitor lo abre fuera de la app.
export function abrirChatGpt() {
  window.open(URL_CHATGPT, "_blank", "noopener,noreferrer");
}