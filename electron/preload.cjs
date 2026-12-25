// Puente seguro entre Electron y la página. La página no puede leer el
// registro de Windows por sí sola; le pide el identificador al proceso principal.
const { contextBridge, ipcRenderer } = require("electron");

// Identificador de este equipo y aviso del inicio de sesión con Google.
contextBridge.exposeInMainWorld("marcstudy", {
  // true si la Store dice que esta instalación es de prueba (no pagó).
  esPruebaStore: ipcRenderer.sendSync("es-prueba-store"),
  abrirStore: () => ipcRenderer.invoke("abrir-store"),
  suscribirse: () => ipcRenderer.invoke("suscribirse"),
  // Identificador estable de este equipo (ya convertido en hash), o null.
  idMaquina: () => ipcRenderer.invoke("id-maquina"),
  // Inicio de sesión con Google en el navegador: { idToken } o { error }.
  loginGoogle: () => ipcRenderer.invoke("google-login"),
  // Aviso de que el navegador volvió del inicio de sesión con Google: { code, state, error }.
  // Devuelve una función para dejar de escuchar.
  onAuthCallback: (alRecibir) => {
    const manejador = (_evento, datos) => alRecibir(datos);
    ipcRenderer.on("auth-callback", manejador);
    return () => ipcRenderer.removeListener("auth-callback", manejador);
  },
});

// Avisos de repaso: la página envía la lista y recibe la orden de abrir repasos.
contextBridge.exposeInMainWorld("electronAPI", {
  sincronizarRepasos: (avisos) => ipcRenderer.invoke("repasos:sincronizar", avisos),
  onNavegar: (cb) => {
    ipcRenderer.on("navegar", (_e, ruta) => cb(ruta));
  },
});