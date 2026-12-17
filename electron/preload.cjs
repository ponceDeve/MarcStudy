// Puente seguro entre Electron y la página. La página no puede leer el
// registro de Windows por sí sola; le pide el identificador al proceso principal.
const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("marcstudy", {
  // Identificador estable de este equipo (ya convertido en hash), o null.
  idMaquina: () => ipcRenderer.invoke("id-maquina"),
  // Aviso de que el navegador volvió del inicio de sesión con Google: { code, state, error }.
  // Devuelve una función para dejar de escuchar.
  onAuthCallback: (alRecibir) => {
    const manejador = (_evento, datos) => alRecibir(datos);
    ipcRenderer.on("auth-callback", manejador);
    return () => ipcRenderer.removeListener("auth-callback", manejador);
  },
});
