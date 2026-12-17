const { app, BrowserWindow, Tray, Menu, Notification, nativeImage, screen, globalShortcut, shell, ipcMain } = require("electron");
const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const { execFile } = require("node:child_process");

const BASE = "/MarcStudy/";
const DIST = path.resolve(__dirname, "..", "dist");
const ICONO = path.join(DIST, "icon.png");
const CLAVE_POMODORO = "mi_estudio_pomodoro_compartido";
const INICIO_OCULTO = process.argv.includes("--oculto");
const CLAVE_REPASOS = "mi_estudio_repasos_log";
const INTERVALOS_REPASO = [1, 3, 7, 21]; // igual que en repasoStorage.js
// Horas del día (formato 24 h) en que te recuerda los repasos pendientes. Cámbialas si quieres.
const HORAS_AVISO_REPASOS = [8, 14, 19];

app.setAppUserModelId("com.junior.estudio");
// Deja que la alarma suene aunque no hayas tocado la ventana
app.commandLine.appendSwitch("autoplay-policy", "no-user-gesture-required");

let ventana = null, mini = null, tray = null, puerto = 0;
let saliendo = false, pomodoroCorriendo = false, ultimo = null, notificado = 0;
let avisoSegundoPlano = false, ultimaNotificacion = null, avisosRepasos = true;

// ───────────── Mini reloj flotante (página interna, lee el mismo localStorage) ─────────────
const MINI_HTML = `<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Mini reloj</title>
<style>
*{box-sizing:border-box;margin:0}
html,body{height:100%;overflow:hidden;user-select:none}
body{font-family:"Segoe UI",system-ui,sans-serif;background:#1B222C;color:#EEF3EF;border:1px solid #3a4656;display:flex;flex-direction:column;justify-content:center;align-items:center;-webkit-app-region:drag;position:relative}
#t{font-size:44px;font-weight:700;letter-spacing:1px;font-variant-numeric:tabular-nums;line-height:1}
#s{font-size:12px;opacity:.75;margin-top:6px;max-width:190px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.b{position:absolute;top:4px;width:22px;height:22px;border:0;background:transparent;color:#EEF3EF;opacity:.6;cursor:pointer;font-size:14px;border-radius:5px;-webkit-app-region:no-drag}
.b:hover{opacity:1;background:#ffffff22}
#abrir{right:28px}#cerrar{right:4px}
.fin #t{color:#ffcc66}
</style></head><body>
<button class="b" id="abrir" title="Abrir MarcStudy">&#10530;</button><button class="b" id="cerrar" title="Cerrar mini reloj">&#10005;</button>
<div id="t">--:--</div><div id="s">Sin pomodoro activo</div>
<script>
const K="${CLAVE_POMODORO}";
const $=function(id){return document.getElementById(id)};
let ultimo=null,finHasta=0;
function leer(){try{const e=JSON.parse(localStorage.getItem(K)||"null");return e&&e.running&&e.endTimestamp?e:null}catch(x){return null}}
function pintar(){
  const e=leer(),ahora=Date.now();
  if(e){
    ultimo=e;
    const s=Math.max(0,Math.round((e.endTimestamp-ahora)/1000));
    $("t").textContent=String(Math.floor(s/60)).padStart(2,"0")+":"+String(s%60).padStart(2,"0");
    $("s").textContent=[e.subject,e.label].filter(Boolean).join(" \\u00b7 ")||"Pomodoro en curso";
    document.body.classList.remove("fin");return;
  }
  if(ultimo){if(ultimo.endTimestamp-ahora<=3000){finHasta=ahora+15000}ultimo=null}
  if(ahora<finHasta){$("t").textContent="\\u00a1Listo!";$("s").textContent="Se acab\\u00f3 el tiempo";document.body.classList.add("fin");return}
  document.body.classList.remove("fin");$("t").textContent="--:--";$("s").textContent="Sin pomodoro activo";
}
setInterval(pintar,250);window.addEventListener("storage",pintar);pintar();
function api(p){fetch("${BASE}__api/"+p,{method:"POST",headers:{"X-Mini":"1"}}).catch(function(){})}
$("abrir").onclick=function(){api("abrir")};
$("cerrar").onclick=function(){api("cerrar-mini")};
</script></body></html>`;

// ───────────── Servidor local (sirve dist igual que GitHub Pages) ─────────────
const MIME = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8", ".webmanifest": "application/manifest+json",
  ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".svg": "image/svg+xml",
  ".mp3": "audio/mpeg", ".opus": "audio/ogg", ".woff": "font/woff", ".woff2": "font/woff2",
  ".ttf": "font/ttf", ".wasm": "application/wasm", ".pdf": "application/pdf",
};

// Página que ve la persona en el navegador al terminar el inicio de sesión con Google.
// Es estática (no muestra nada de lo que llega en la URL) y borra los parámetros de la barra.
const AUTH_HTML = `<!doctype html><html lang="es"><meta charset="utf-8"><title>MarcStudy</title><meta name="viewport" content="width=device-width,initial-scale=1"><body style="font-family:system-ui,sans-serif;text-align:center;padding:3rem"><h2>Listo</h2><p>Puedes cerrar esta pestaña y volver a MarcStudy.</p><script>history.replaceState(null,"",location.pathname)</script></body></html>`;

const servidor = http.createServer((req, res) => {
  let ruta;
  try { ruta = decodeURIComponent(req.url.split("?")[0]); }
  catch { res.writeHead(400); return res.end(); }
  if (!ruta.startsWith(BASE)) { res.writeHead(302, { Location: BASE }); return res.end(); }

  // Retorno del inicio de sesión con Google: el navegador del sistema vuelve aquí con un
  // código de un solo uso. Se entrega a la ventana, que solo lo acepta si el "state"
  // coincide con el que ella misma generó; además el código no sirve sin el verificador
  // PKCE, que nunca sale de la app.
  if (req.method === "GET" && ruta === BASE + "auth-callback") {
    const q = new URL(req.url, "http://127.0.0.1").searchParams;
    const dato = (k, max) => String(q.get(k) || "").slice(0, max);
    if (ventana && !ventana.isDestroyed()) {
      ventana.webContents.send("auth-callback", {
        code: dato("code", 200), state: dato("state", 200), error: dato("error", 50),
      });
      mostrarVentana();
    }
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" });
    return res.end(AUTH_HTML);
  }

  // Acciones del mini reloj (el header personalizado impide que otras webs las disparen)
  if (req.method === "POST" && ruta.startsWith(BASE + "__api/")) {
    if (req.headers["x-mini"] !== "1") { res.writeHead(403); return res.end(); }
    const accion = ruta.slice((BASE + "__api/").length);
    if (accion === "abrir") mostrarVentana();
    else if (accion === "cerrar-mini") cerrarMini();
    res.writeHead(204);
    return res.end();
  }
  if (ruta === BASE + "mini.html") {
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    return res.end(MINI_HTML);
  }

  let archivo = path.resolve(DIST, "." + path.sep + ruta.slice(BASE.length));
  if (archivo !== DIST && !archivo.startsWith(DIST + path.sep)) { res.writeHead(403); return res.end(); }
  let stat = null;
  try { stat = fs.statSync(archivo); } catch {}
  if (!stat || stat.isDirectory()) {
    archivo = path.join(DIST, "index.html");
    try { stat = fs.statSync(archivo); }
    catch { res.writeHead(404); return res.end("Falta dist. Ejecuta: npm run build"); }
  }
  const cab = { "Content-Type": MIME[path.extname(archivo).toLowerCase()] || "application/octet-stream", "Accept-Ranges": "bytes" };
  const r = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || "");
  if (r && (r[1] || r[2])) {
    const ini = r[1] ? parseInt(r[1], 10) : stat.size - parseInt(r[2], 10);
    const fin = Math.min(r[1] && r[2] ? parseInt(r[2], 10) : stat.size - 1, stat.size - 1);
    if (ini > fin || ini < 0) { res.writeHead(416, { "Content-Range": `bytes */${stat.size}` }); return res.end(); }
    res.writeHead(206, { ...cab, "Content-Range": `bytes ${ini}-${fin}/${stat.size}`, "Content-Length": fin - ini + 1 });
    return fs.createReadStream(archivo, { start: ini, end: fin }).pipe(res);
  }
  res.writeHead(200, { ...cab, "Content-Length": stat.size });
  fs.createReadStream(archivo).pipe(res);
});

// Puerto fijo para que no se pierda el progreso guardado (localStorage)
function iniciar(p, intentos = 0) {
  return new Promise((resolve, reject) => {
    servidor.once("error", (e) => {
      if (e.code === "EADDRINUSE" && intentos < 10) iniciar(p + 1, intentos + 1).then(resolve, reject);
      else reject(e);
    });
    servidor.listen(p, "127.0.0.1", () => resolve(p));
  });
}

// ───────────── Identificador del equipo (para la licencia) ─────────────
// Windows guarda un GUID único de la instalación en el registro. No cambia al
// borrar o volver a descargar el .exe, así que sirve para reconocer el equipo.
// No se manda el valor real: solo un hash.
function leerMachineGuid() {
  return new Promise((resolve) => {
    const reg = path.join(process.env.windir || "C:\\Windows", "System32", "reg.exe");
    execFile(
      reg,
      ["query", "HKLM\\SOFTWARE\\Microsoft\\Cryptography", "/v", "MachineGuid"],
      { windowsHide: true, timeout: 5000 },
      (error, salida) => {
        if (error) return resolve(null);
        const m = /MachineGuid\s+REG_SZ\s+(\S+)/i.exec(String(salida));
        resolve(m ? m[1] : null);
      }
    );
  });
}
ipcMain.handle("id-maquina", async () => {
  const guid = await leerMachineGuid();
  if (!guid) return null;
  return "win-" + crypto.createHash("sha256").update("marcstudy:" + guid).digest("hex").slice(0, 32);
});

// ───────────── Ventanas ─────────────
function mostrarVentana() {
  if (!ventana || ventana.isDestroyed()) return;
  if (ventana.isMinimized()) ventana.restore();
  ventana.show();
  ventana.focus();
}

function abrirMini() {
  if (mini && !mini.isDestroyed()) { mini.show(); return; }
  const { workArea } = screen.getPrimaryDisplay();
  mini = new BrowserWindow({
    width: 230, height: 96,
    x: workArea.x + workArea.width - 250, y: workArea.y + 20,
    frame: false, resizable: false, maximizable: false, minimizable: false, fullscreenable: false,
    skipTaskbar: true, alwaysOnTop: true, backgroundColor: "#1B222C", title: "Mini reloj",
    webPreferences: { backgroundThrottling: false },
  });
  mini.setAlwaysOnTop(true, "screen-saver");
  mini.loadURL(`http://127.0.0.1:${puerto}${BASE}mini.html`);
  mini.on("closed", () => { mini = null; actualizarMenu(); });
  actualizarMenu();
}
function cerrarMini() { if (mini && !mini.isDestroyed()) mini.close(); }
function alternarMini() { if (mini && !mini.isDestroyed()) cerrarMini(); else abrirMini(); }

// ───────────── Bandeja e inicio con Windows ─────────────
function opcionesInicio() {
  // En la versión portable, process.execPath apunta a una carpeta temporal:
  // el .exe real está en PORTABLE_EXECUTABLE_FILE.
  return { path: process.env.PORTABLE_EXECUTABLE_FILE || process.execPath, args: ["--oculto"] };
}
function actualizarMenu() {
  if (!tray) return;
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: "Abrir MarcStudy", click: mostrarVentana },
    { label: "Mini reloj flotante (Ctrl+Alt+M)", type: "checkbox", checked: !!(mini && !mini.isDestroyed()), click: alternarMini },
    { label: "Recordatorios de repasos", type: "checkbox", checked: avisosRepasos, click: (item) => cambiarAvisosRepasos(item.checked) },
    {
      label: "Iniciar con Windows", type: "checkbox", enabled: app.isPackaged,
      checked: app.isPackaged && app.getLoginItemSettings(opcionesInicio()).openAtLogin,
      click: (item) => app.setLoginItemSettings({ ...opcionesInicio(), openAtLogin: item.checked }),
    },
    { type: "separator" },
    { label: "Salir", click: salir },
  ]));
}
function crearTray() {
  tray = new Tray(nativeImage.createFromPath(ICONO).resize({ width: 16, height: 16 }));
  tray.setToolTip("MarcStudy");
  tray.on("click", mostrarVentana);
  actualizarMenu();
}
function salir() { saliendo = true; app.quit(); }

// ───────────── Notificaciones del pomodoro ─────────────
function avisar(titulo, cuerpo, alHacerClic = mostrarVentana) {
  if (!Notification.isSupported()) return;
  ultimaNotificacion = new Notification({ title: titulo, body: cuerpo, icon: nativeImage.createFromPath(ICONO) });
  ultimaNotificacion.on("click", alHacerClic);
  ultimaNotificacion.show();
}
function notificarFin(e) {
  if (notificado === e.endTimestamp) return;
  notificado = e.endTimestamp;
  const enSegundoPlano = !ventana || ventana.isDestroyed() || !ventana.isVisible() || ventana.isMinimized() || !ventana.isFocused();
  if (!enSegundoPlano) return; // si estás viendo la app, ella misma avisa
  avisar("¡Se acabó el tiempo!", [e.subject, e.label].filter(Boolean).join(" · ") || "Terminó tu pomodoro");
  if (ventana && !ventana.isDestroyed()) ventana.flashFrame(true);
}
async function vigilarPomodoro() {
  if (!ventana || ventana.isDestroyed()) return;
  let e;
  try {
    const raw = await ventana.webContents.executeJavaScript(`localStorage.getItem(${JSON.stringify(CLAVE_POMODORO)})`);
    const dato = raw ? JSON.parse(raw) : null;
    e = dato && dato.running && dato.endTimestamp ? dato : null;
  } catch { return; } // la página aún está cargando
  pomodoroCorriendo = !!e;
  if (e) {
    ultimo = e;
    if (Date.now() >= e.endTimestamp) notificarFin(e);
  } else if (ultimo) {
    if (ultimo.endTimestamp - Date.now() <= 3000) notificarFin(ultimo); // terminó (no fue pausa)
    ultimo = null;
  }
}

// ───────────── Recordatorios de repasos ─────────────
function aISO(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
// Misma regla que proximoRepaso() de la app: toca repasar cuando la fecha del próximo repaso es hoy o ya pasó
function repasosPendientes(log) {
  const hoy = aISO(new Date());
  const pendientes = [];
  for (const e of Array.isArray(log) ? log : []) {
    const hechos = Array.isArray(e.repasosDone) ? e.repasosDone : [];
    const i = INTERVALOS_REPASO.findIndex((_, k) => !hechos.includes(k));
    if (i === -1) continue; // ya completó los 4 repasos
    const base = (i > 0 && e.fechasRepasos && e.fechasRepasos[i - 1]) || e.fechaCompletado;
    if (!base) continue;
    const [y, m, d] = base.split("-").map(Number);
    if (aISO(new Date(y, m - 1, d + INTERVALOS_REPASO[i])) <= hoy) pendientes.push(e);
  }
  return pendientes;
}
const leerLS = (clave) => ventana.webContents.executeJavaScript(`localStorage.getItem(${JSON.stringify(clave)})`);
const escribirLS = (clave, valor) => ventana.webContents.executeJavaScript(`localStorage.setItem(${JSON.stringify(clave)}, ${JSON.stringify(valor)})`);

function cambiarAvisosRepasos(activo) {
  avisosRepasos = activo;
  if (ventana && !ventana.isDestroyed()) escribirLS("marcstudy_repasos_avisos", activo ? "on" : "off").catch(() => {});
  actualizarMenu();
}
function irARepasos() {
  mostrarVentana();
  if (!ventana || ventana.isDestroyed()) return;
  ventana.webContents.executeJavaScript(
    `if (!location.pathname.endsWith("/repaso")) { history.pushState({}, "", "${BASE}repaso"); dispatchEvent(new PopStateEvent("popstate")); }`
  ).catch(() => {});
}
async function vigilarRepasos() {
  if (!ventana || ventana.isDestroyed()) return;
  try {
    const activo = (await leerLS("marcstudy_repasos_avisos")) !== "off";
    if (activo !== avisosRepasos) { avisosRepasos = activo; actualizarMenu(); }
    if (!avisosRepasos) return;
    const ahora = new Date();
    const hora = HORAS_AVISO_REPASOS.filter((h) => h <= ahora.getHours()).pop();
    if (hora === undefined) return; // todavía es muy temprano
    const turno = `${aISO(ahora)}#${hora}`;
    if ((await leerLS("marcstudy_repasos_ultimo_aviso")) === turno) return; // ya avisó en este horario
    const pendientes = repasosPendientes(JSON.parse((await leerLS(CLAVE_REPASOS)) || "[]"));
    if (pendientes.length === 0) return;
    if (ventana.isVisible() && !ventana.isMinimized() && ventana.isFocused()) return; // ya estás en la app
    await escribirLS("marcstudy_repasos_ultimo_aviso", turno);
    const lista = pendientes.slice(0, 3).map((e) => (e.tema ? `${e.subject}: ${e.tema}` : e.subject)).join("\n");
    const extra = pendientes.length > 3 ? `\ny ${pendientes.length - 3} más…` : "";
    avisar(
      pendientes.length === 1 ? "Tienes 1 repaso pendiente" : `Tienes ${pendientes.length} repasos pendientes`,
      lista + extra,
      irARepasos
    );
  } catch { /* la página aún está cargando */ }
}

// ───────────── Arranque ─────────────
async function iniciarApp() {
  puerto = await iniciar(45173);
  ventana = new BrowserWindow({
    width: 1280, height: 800, minWidth: 420, minHeight: 600,
    show: !INICIO_OCULTO,
    autoHideMenuBar: true, title: "MarcStudy", icon: ICONO,
    // Sin esto Windows "duerme" los temporizadores cuando la ventana está minimizada u oculta
    webPreferences: { backgroundThrottling: false, preload: path.join(__dirname, "preload.cjs") },
  });
  ventana.setMenuBarVisibility(false);
  ventana.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:/i.test(url)) shell.openExternal(url);
    return { action: "deny" };
  });
  ventana.on("focus", () => ventana.flashFrame(false));
  // Si hay un pomodoro corriendo, la X lo manda a la bandeja en vez de cerrar la app
  ventana.on("close", (ev) => {
    if (!saliendo && pomodoroCorriendo) {
      ev.preventDefault();
      ventana.hide();
      if (!avisoSegundoPlano) {
        avisoSegundoPlano = true;
        avisar("MarcStudy sigue en segundo plano", "Tu pomodoro sigue corriendo. Para cerrar del todo: icono de la bandeja → Salir.");
      }
    }
  });
  ventana.on("closed", () => { ventana = null; cerrarMini(); app.quit(); });
  ventana.loadURL(`http://127.0.0.1:${puerto}${BASE}`);

  crearTray();
  globalShortcut.register("CommandOrControl+Alt+M", alternarMini);
  setInterval(vigilarPomodoro, 1000);
  setTimeout(vigilarRepasos, 8000); // espera a que cargue la app
  setInterval(vigilarRepasos, 60 * 1000);
}

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.whenReady().then(iniciarApp).catch(() => app.quit());
  app.on("second-instance", mostrarVentana);
  app.on("before-quit", () => { saliendo = true; });
  app.on("will-quit", () => globalShortcut.unregisterAll());
  app.on("window-all-closed", () => app.quit());
}