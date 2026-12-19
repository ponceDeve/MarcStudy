// Notificaciones locales para la app Android (APK).
// En web y Electron no hace nada: el EXE usa utils/notificacionesEscritorio.js.
import { Capacitor } from "@capacitor/core";
import { App } from "@capacitor/app";
import { LocalNotifications } from "@capacitor/local-notifications";
import { leerPomodoroCompartido } from "../lib/pomodoroShared";
import { calcularAvisosRepaso, TOTAL_AVISOS_REPASO } from "../lib/avisosRepaso";

const ID_POMODORO = 1001;
const ID_REPASOS_BASE = 2000; // 2000..2020
const CANAL = "marcstudy";
const CLAVE_PERMISO_ALARMAS = "marcstudy_permiso_alarmas_pedido";

const esApk = () => Capacitor.isNativePlatform();

// Llamar una vez al arrancar la app.
export async function iniciarNotificaciones() {
  if (!esApk()) return;
  try {
    if (Capacitor.getPlatform() === "android") {
      await LocalNotifications.createChannel({
        id: CANAL,
        name: "MarcStudy",
        description: "Pomodoro y repasos",
        importance: 4,
        visibility: 1,
        vibration: true,
      });
    }

    const { display } = await LocalNotifications.checkPermissions();
    if (display !== "granted") await LocalNotifications.requestPermissions();

    await pedirPermisoAlarmasExactas();

    // Al tocar un aviso de repasos, abrir la pantalla de repasos
    LocalNotifications.addListener("localNotificationActionPerformed", (ev) => {
      const ruta = ev.notification?.extra?.ruta;
      if (!ruta) return;
      const base = import.meta.env.BASE_URL.replace(/\/$/, "");
      window.history.pushState({}, "", base + ruta);
      window.dispatchEvent(new PopStateEvent("popstate"));
    });

    // App en primer plano: no hay avisos programados (la propia app avisa).
    // App en segundo plano: programar avisos para que suenen con la app cerrada.
    App.addListener("appStateChange", ({ isActive }) => {
      if (isActive) cancelarAvisos();
      else programarAvisos();
    });

    const { isActive } = await App.getState();
    if (!isActive) programarAvisos();
  } catch (e) {
    console.error("Notificaciones: error al iniciar", e);
  }
}

// Android 12+: las alarmas exactas requieren permiso. Se pide una sola vez
// para no molestar en cada apertura.
async function pedirPermisoAlarmasExactas() {
  if (Capacitor.getPlatform() !== "android") return;
  if (localStorage.getItem(CLAVE_PERMISO_ALARMAS)) return;
  try {
    const { exact_alarm } = await LocalNotifications.checkExactNotificationSetting();
    if (exact_alarm === "granted") return;
    localStorage.setItem(CLAVE_PERMISO_ALARMAS, "1");
    await LocalNotifications.changeExactNotificationSetting(); // abre Ajustes de Android
  } catch (e) {
    console.error("Notificaciones: permiso de alarmas", e);
  }
}

export async function cancelarAvisos() {
  if (!esApk()) return;
  const ids = [ID_POMODORO, ...Array.from({ length: TOTAL_AVISOS_REPASO }, (_, k) => ID_REPASOS_BASE + k)];
  try {
    await LocalNotifications.cancel({ notifications: ids.map((id) => ({ id })) });
  } catch (e) {
    console.error("Notificaciones: error al cancelar", e);
  }
}

async function programarAvisos() {
  if (!esApk()) return;
  await cancelarAvisos();
  const notificaciones = [...notificacionPomodoro(), ...notificacionesRepasos()];
  if (notificaciones.length === 0) return;
  try {
    await LocalNotifications.schedule({ notifications: notificaciones });
  } catch (e) {
    console.error("Notificaciones: error al programar", e);
  }
}

// Mismo texto que el aviso de Pomodoro en electron/main.cjs
function notificacionPomodoro() {
  const e = leerPomodoroCompartido();
  if (!e || !e.running || !e.endTimestamp || e.endTimestamp <= Date.now()) return [];
  return [
    {
      id: ID_POMODORO,
      title: "¡Se acabó el tiempo!",
      body: [e.subject, e.label].filter(Boolean).join(" · ") || "Terminó tu pomodoro",
      channelId: CANAL,
      schedule: { at: new Date(e.endTimestamp), allowWhileIdle: true },
    },
  ];
}

// Mismo cálculo que en el EXE (lib/avisosRepaso.js): mismas horas y textos.
function notificacionesRepasos() {
  return calcularAvisosRepaso().map((a, k) => ({
    id: ID_REPASOS_BASE + k,
    title: a.titulo,
    body: a.cuerpo,
    channelId: CANAL,
    schedule: { at: new Date(a.at), allowWhileIdle: true },
    extra: { ruta: a.ruta },
  }));
}
