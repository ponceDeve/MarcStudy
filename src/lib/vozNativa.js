// En el APK, el WebView de Android no trae la voz del navegador.
// Este archivo la reemplaza por la voz del celular. En la web y el .exe no hace nada.
import { Capacitor } from "@capacitor/core";
import { TextToSpeech } from "@capacitor-community/text-to-speech";

if (Capacitor.isNativePlatform() && !("speechSynthesis" in window)) {
  let turno = 0;
  let cola = Promise.resolve();

  window.SpeechSynthesisUtterance = class {
    constructor(text) {
      this.text = text;
      this.lang = "es-PE";
      this.rate = 1;
    }
  };

  window.speechSynthesis = {
    getVoices: () => [],
    cancel() {
      turno++;
      cola = TextToSpeech.stop().catch(() => {});
    },
    speak(u) {
      const mio = turno;
      cola = cola.then(async () => {
        if (mio !== turno || !String(u.text).trim()) return;
        try {
          await TextToSpeech.speak({ text: String(u.text), lang: u.lang, rate: u.rate });
          if (mio === turno) u.onend?.();
        } catch (e) {
          if (mio === turno) u.onerror?.(e);
        }
      });
    },
  };
}
