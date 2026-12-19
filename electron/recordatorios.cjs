// Avisos de repaso para el EXE (Windows), con el sistema de notificaciones
// de Electron. La ventana calcula la lista con lib/avisosRepaso.js (las mismas
// horas y textos que en el APK) y la envía aquí; este archivo la programa y
// muestra cada aviso a su hora.
const { Notification, ipcMain } = require("electron");

const MAX_AVISOS = 21;
const MAX_TIMEOUT = 2147483647; // límite de setTimeout (~24 días)
let timers = [];

function limpiar() {
  timers.forEach(clearTimeout);
  timers = [];
}

function mostrar(aviso, getWin) {
  const win = getWin();
  // Si la app ya está en primer plano, no hace falta avisar.
  if (win && !win.isDestroyed() && win.isVisible() && !win.isMinimized() && win.isFocused()) return;
  const n = new Notification({ title: aviso.titulo, body: aviso.cuerpo });
  n.on("click", () => {
    const w = getWin();
    if (!w || w.isDestroyed()) return;
    if (w.isMinimized()) w.restore();
    w.show();
    w.focus();
    w.webContents.send("navegar", aviso.ruta);
  });
  n.show();
}

function programar(avisos, getWin) {
  limpiar();
  const ahora = Date.now();
  for (const a of avisos.slice(0, MAX_AVISOS)) {
    const ms = new Date(a.at).getTime() - ahora;
    if (!(ms > 0) || ms > MAX_TIMEOUT) continue;
    timers.push(setTimeout(() => mostrar(a, getWin), ms));
  }
  return timers.length;
}

// Llamar una vez, después de crear la ventana principal (en main.cjs).
function iniciarRecordatorios(getWin) {
  ipcMain.handle("repasos:sincronizar", (_evento, avisos) => {
    if (!Array.isArray(avisos)) return 0;
    return programar(avisos, getWin);
  });
}

module.exports = { iniciarRecordatorios };
