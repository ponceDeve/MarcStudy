// Licencia de la app (APK y EXE), ahora ligada a una cuenta de Google.
//
// El servidor (servidor-licencias) es quien decide si la licencia está activa y
// quien permite UNA sola sesión por cuenta. Aquí solo se guarda la sesión que el
// servidor entregó y el último estado que confirmó:
//   - sin internet la app sigue funcionando hasta DIAS_GRACIA días desde la
//     última comprobación con el servidor;
//   - si el servidor dice que la sesión se cerró (otro dispositivo, cierre de
//     sesión, cuenta suspendida…) la sesión local se borra.
//
// Instalaciones antiguas (clave guardada en "licencia_datos"): siguen
// funcionando mientras PERMITIR_LICENCIA_ANTIGUA sea true. Al iniciar sesión con
// Google, la clave guardada se vincula automáticamente a la cuenta.
import {
  URL_SERVIDOR,
  EXIGIR_LICENCIA,
  MOSTRAR_LOGIN,
  PERMITIR_LICENCIA_ANTIGUA,
} from "./configTienda";

const CLAVE_SESION = "licencia_sesion";
const CLAVE_DATOS = "licencia_datos";
const CLAVE_ID = "licencia_idDispositivo";
const CLAVE_FLUJO = "licencia_flujoNativo";
const CLAVE_MOTIVO = "licencia_motivoCierre";

const DIA_MS = 86400000;
const DIAS_GRACIA = 7;
const DIAS_PARA_REVISAR_ANTIGUA = 7;
const INTERVALO_COMPROBACION_MS = 5 * 60 * 1000;
const ESPERA_MINIMA_ENTRE_COMPROBACIONES_MS = 60 * 1000;
const VIGENCIA_FLUJO_MS = 10 * 60 * 1000;
const MARGEN_ACCESO_MS = 30 * 1000;

const SCHEME_ANDROID = "com.junior.estudio://auth";

const ERRORES_DE_SESION = new Set([
  "session_replaced",
  "session_ended",
  "session_compromised",
  "session_expired",
  "session_revoked",
  "account_suspended",
]);

// ───────────── Almacenamiento ─────────────
function leerJson(clave) {
  try {
    return JSON.parse(localStorage.getItem(clave) || "null");
  } catch {
    return null;
  }
}

function escribir(clave, valor) {
  try {
    localStorage.setItem(clave, JSON.stringify(valor));
  } catch {
    /* sin almacenamiento */
  }
}

function quitar(clave) {
  try {
    localStorage.removeItem(clave);
  } catch {
    /* nada que borrar */
  }
}

let cacheSesion;
let cacheAntigua;

function olvidarCache() {
  cacheSesion = undefined;
  cacheAntigua = undefined;
}

if (typeof window !== "undefined" && window.addEventListener) {
  window.addEventListener("storage", () => {
    olvidarCache();
    notificar();
  });
}

function leerSesion() {
  if (cacheSesion === undefined) {
    const s = leerJson(CLAVE_SESION);
    cacheSesion =
      s && typeof s.access === "string" && typeof s.refresh === "string"
        ? s
        : null;
  }
  return cacheSesion;
}

function guardarSesion(s) {
  escribir(CLAVE_SESION, s);
  olvidarCache();
}

function borrarSesion() {
  quitar(CLAVE_SESION);
  olvidarCache();
}

function leerDatosAntiguos() {
  if (cacheAntigua === undefined) {
    const d = leerJson(CLAVE_DATOS);
    cacheAntigua = d && typeof d.clave === "string" ? d : null;
  }
  return cacheAntigua;
}

function guardarDatosAntiguos(d) {
  escribir(CLAVE_DATOS, d);
  olvidarCache();
}

function borrarDatosAntiguos() {
  quitar(CLAVE_DATOS);
  olvidarCache();
}

// ───────────── Estado para la interfaz ─────────────
let estadoUI = { fase: "libre", error: "" };
let snapshot = null;
const oyentes = new Set();

function construirSnapshot() {
  const s = leerSesion();
  const motivo = leerJson(CLAVE_MOTIVO);

  return {
    sesion: s
      ? { email: s.user?.email || "", nombre: s.user?.name || "" }
      : null,
    licencia: s?.licencia?.status || "none",
    activa: tieneLicencia(),
    fase: estadoUI.fase,
    error: estadoUI.error,
    motivoCierre: motivo?.motivo || "",
  };
}

function notificar() {
  snapshot = construirSnapshot();
  oyentes.forEach((fn) => fn());
}

function ponerFase(fase, error = "") {
  estadoUI = { fase, error };
  notificar();
}

export function suscribir(fn) {
  oyentes.add(fn);
  return () => oyentes.delete(fn);
}

export function leerEstado() {
  if (!snapshot) snapshot = construirSnapshot();
  return snapshot;
}

export function descartarMotivoCierre() {
  quitar(CLAVE_MOTIVO);
  notificar();
}

export function limpiarError() {
  if (estadoUI.fase === "error") ponerFase("libre");
}

// ───────────── ¿Hay licencia? ─────────────
function licenciaVigente(s) {
  const l = s.licencia;
  if (!l || l.status !== "active") return false;
  if (l.expires_at && l.expires_at <= Date.now()) return false;
  return Date.now() - (s.comprobadoEn || 0) < DIAS_GRACIA * DIA_MS;
}

export function tieneLicencia() {
  // Prueba de Microsoft Store: se comporta como la versión sin licencia.
  if (window.marcstudy?.esPruebaStore) return false;
  if (!EXIGIR_LICENCIA) return true;

  const s = leerSesion();
  if (s) return licenciaVigente(s);

  return PERMITIR_LICENCIA_ANTIGUA && !!leerDatosAntiguos();
}

// Texto del botón de acceso a la licencia.
export function textoAccesoLicencia() {
  return leerSesion()
    ? "Gestionar licencia"
    : "Iniciar sesión con Google";
}

// ───────────── Identificadores ─────────────
export async function idDispositivo() {
  try {
    const idMaquina = await window.marcstudy?.idMaquina?.();
    if (typeof idMaquina === "string" && idMaquina) return idMaquina;
  } catch {
    /* sin puente */
  }

  try {
    let id = localStorage.getItem(CLAVE_ID);

    if (!id) {
      id =
        typeof crypto !== "undefined" && crypto.randomUUID
          ? crypto.randomUUID()
          : `d-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;

      localStorage.setItem(CLAVE_ID, id);
    }

    return id;
  } catch {
    return "sin-identificador";
  }
}

function esElectron() {
  return typeof navigator !== "undefined" && /Electron/i.test(navigator.userAgent);
}

function esAndroidNativo() {
  try {
    return !!globalThis.Capacitor?.isNativePlatform?.() && !esElectron();
  } catch {
    return false;
  }
}

export function loginNativo() {
  return esElectron() || esAndroidNativo();
}

function etiquetaDispositivo() {
  if (esElectron()) return "Windows (app)";
  if (esAndroidNativo()) return "Android (app)";
  return "Web";
}

// ───────────── Llamadas al servidor ─────────────
async function pedir(ruta, { metodo = "GET", cuerpo, token } = {}) {
  if (!URL_SERVIDOR) {
    return { ok: false, status: 0, error: "sin_servidor" };
  }

  try {
    const headers = {};

    if (cuerpo !== undefined) headers["Content-Type"] = "application/json";
    if (token) headers.Authorization = `Bearer ${token}`;

    const respuesta = await fetch(
      `${URL_SERVIDOR.replace(/\/$/, "")}${ruta}`,
      {
        method: metodo,
        headers,
        body: cuerpo !== undefined ? JSON.stringify(cuerpo) : undefined,
      }
    );

    let datos = null;

    try {
      datos = await respuesta.json();
    } catch {
      /* respuesta sin JSON */
    }

    if (datos?.ok === true) {
      return { ok: true, status: respuesta.status, datos };
    }

    return {
      ok: false,
      status: respuesta.status,
      error: datos?.error || "error",
      datos,
    };
  } catch {
    return { ok: false, status: 0, error: "red" };
  }
}

let renovando = null;

function renovarSesion() {
  if (renovando) return renovando;

  renovando = (async () => {
    const s = leerSesion();
    if (!s) return null;

    const r = await pedir("/session/refresh", {
      metodo: "POST",
      cuerpo: { refresh_token: s.refresh },
    });

    if (r.ok) {
      const d = r.datos;

      const nueva = {
        ...s,
        access: d.access_token,
        accessExp: d.access_expires_at,
        refresh: d.refresh_token,
        refreshExp: d.refresh_expires_at,
        licencia: d.license,
        comprobadoEn: Date.now(),
      };

      guardarSesion(nueva);
      return nueva;
    }

    if (ERRORES_DE_SESION.has(r.error) || r.error === "invalid_token") {
      cerrarLocal(r.error);
      return null;
    }

    return s;
  })().finally(() => {
    renovando = null;
  });

  return renovando;
}

async function conSesion(ruta, opciones = {}) {
  let s = leerSesion();

  if (!s) return { ok: false, status: 401, error: "sin_sesion" };

  if ((s.accessExp || 0) - Date.now() < MARGEN_ACCESO_MS) {
    s = await renovarSesion();
    if (!s) return { ok: false, status: 401, error: "sin_sesion" };
  }

  let r = await pedir(ruta, { ...opciones, token: s.access });

  if (!r.ok && (r.error === "access_expired" || r.error === "invalid_token")) {
    s = await renovarSesion();
    if (!s) return { ok: false, status: 401, error: "sin_sesion" };

    r = await pedir(ruta, { ...opciones, token: s.access });
  }

  if (!r.ok && ERRORES_DE_SESION.has(r.error)) cerrarLocal(r.error);

  return r;
}

function cerrarLocal(motivo) {
  borrarSesion();

  if (motivo && motivo !== "session_ended") {
    escribir(CLAVE_MOTIVO, { motivo, en: Date.now() });
  }

  ponerFase("libre");
}

// ───────────── Inicio de sesión ─────────────
let reclamoAntiguoIntentado = false;

async function aceptarLogin(d) {
  quitar(CLAVE_MOTIVO);
  reclamoAntiguoIntentado = false;

  guardarSesion({
    access: d.access_token,
    accessExp: d.access_expires_at,
    refresh: d.refresh_token,
    refreshExp: d.refresh_expires_at,
    user: d.user,
    licencia: d.license,
    comprobadoEn: Date.now(),
  });

  await vincularClaveAntigua();
  ponerFase("libre");

  return { ok: true };
}

async function vincularClaveAntigua() {
  const datos = leerDatosAntiguos();
  const s = leerSesion();

  if (!datos || !s || s.licencia?.status === "active" || reclamoAntiguoIntentado) {
    return;
  }

  const r = await conSesion("/license/claim-legacy", {
    metodo: "POST",
    cuerpo: { clave: datos.clave },
  });

  if (r.ok) {
    borrarDatosAntiguos();

    const actual = leerSesion();

    if (actual) {
      guardarSesion({
        ...actual,
        licencia: r.datos.license,
        comprobadoEn: Date.now(),
      });
    }

    reclamoAntiguoIntentado = true;
  } else if (!["red", "sin_servidor", "error", "sin_sesion"].includes(r.error)) {
    reclamoAntiguoIntentado = true;
  }
}

// ───────────── Inicio de sesión con Google ─────────────
export async function pedirNonceWeb() {
  const r = await pedir("/auth/nonce");
  return r.ok ? r.datos.nonce : null;
}

export async function iniciarSesionConIdToken(idToken) {
  ponerFase("validando");

  const r = await pedir("/auth/google", {
    metodo: "POST",
    cuerpo: { id_token: idToken, device: etiquetaDispositivo() },
  });

  if (!r.ok) {
    ponerFase("error", r.error);
    return { ok: false, motivo: r.error };
  }

  return aceptarLogin(r.datos);
}

// ───────────── Inicio de sesión nativo ─────────────
function aleatorioB64url(bytes) {
  const b = crypto.getRandomValues(new Uint8Array(bytes));
  let s = "";

  for (const x of b) s += String.fromCharCode(x);

  return btoa(s)
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

async function desafioPkce(verifier) {
  const hash = new Uint8Array(
    await crypto.subtle.digest(
      "SHA-256",
      new TextEncoder().encode(verifier)
    )
  );

  let s = "";

  for (const x of hash) s += String.fromCharCode(x);

  return btoa(s)
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

export async function iniciarSesionNativa() {
  if (!URL_SERVIDOR) {
    ponerFase("error", "sin_servidor");
    return { ok: false, motivo: "sin_servidor" };
  }

  const plataforma = esElectron() ? "electron" : "android";

  const redirect =
    plataforma === "electron"
      ? `http://127.0.0.1:${location.port}/MarcStudy/auth-callback`
      : SCHEME_ANDROID;

  const verifier = aleatorioB64url(48);
  const state = aleatorioB64url(16);

  escribir(CLAVE_FLUJO, {
    verifier,
    state,
    plataforma,
    creadoEn: Date.now(),
  });

  const url =
    `${URL_SERVIDOR.replace(/\/$/, "")}/auth/start?` +
    new URLSearchParams({
      platform: plataforma,
      redirect,
      challenge: await desafioPkce(verifier),
      state,
    });

  try {
    if (plataforma === "electron") {
      window.open(url, "_blank");
    } else {
      const { Browser } = await import("@capacitor/browser");
      await Browser.open({ url });
    }
  } catch {
    quitar(CLAVE_FLUJO);
    ponerFase("error", "error");
    return { ok: false, motivo: "error" };
  }

  ponerFase("esperando");

  return { ok: true, esperando: true };
}

export function cancelarInicioNativo() {
  quitar(CLAVE_FLUJO);
  ponerFase("libre");
}

export async function procesarRetornoNativo({ code, state, error } = {}) {
  const flujo = leerJson(CLAVE_FLUJO);

  if (!flujo || typeof state !== "string" || state !== flujo.state) return;

  if (Date.now() - (flujo.creadoEn || 0) > VIGENCIA_FLUJO_MS) {
    quitar(CLAVE_FLUJO);
    ponerFase("error", "flujo_expirado");
    return;
  }

  quitar(CLAVE_FLUJO);

  if (error || !code) {
    ponerFase("error", error || "error");
    return;
  }

  ponerFase("validando");

  const r = await pedir("/auth/exchange", {
    metodo: "POST",
    cuerpo: {
      code,
      code_verifier: flujo.verifier,
      device: etiquetaDispositivo(),
    },
  });

  if (!r.ok) {
    ponerFase("error", r.error);
    return;
  }

  await aceptarLogin(r.datos);
}

// ───────────── Licencia ─────────────
export async function activarLicencia(clave) {
  const r = await conSesion("/license/claim-legacy", {
    metodo: "POST",
    cuerpo: { clave },
  });

  if (!r.ok) {
    return {
      ok: false,
      motivo: r.error === "sin_sesion" ? "no_sesion" : r.error,
    };
  }

  const s = leerSesion();

  if (s) {
    guardarSesion({
      ...s,
      licencia: r.datos.license,
      comprobadoEn: Date.now(),
    });
  }

  borrarDatosAntiguos();
  notificar();

  return { ok: true };
}

export async function comprobarSesion() {
  if (!leerSesion()) return;

  const r = await conSesion("/session/check");

  if (r.ok) {
    const s = leerSesion();

    if (s) {
      guardarSesion({
        ...s,
        user: r.datos.user,
        licencia: r.datos.license,
        comprobadoEn: Date.now(),
      });

      await vincularClaveAntigua();
    }
  }

  notificar();
}

export async function cerrarSesion() {
  if (leerSesion()) {
    await conSesion("/session/logout", { metodo: "POST" });
  }

  borrarSesion();
  quitar(CLAVE_MOTIVO);
  ponerFase("libre");
}

async function revalidarAntigua() {
  const datos = leerDatosAntiguos();
  if (!datos) return;

  if ((Date.now() - (datos.validadaEn || 0)) / DIA_MS < DIAS_PARA_REVISAR_ANTIGUA) {
    return;
  }

  const r = await pedir("/validar", {
    metodo: "POST",
    cuerpo: { clave: datos.clave, hwid: await idDispositivo() },
  });

  const valido = r.datos?.valid === true;
  const motivo = r.datos?.reason;

  if (valido) {
    guardarDatosAntiguos({ ...datos, validadaEn: Date.now() });
    return;
  }

  const definitivo = ["invalid_key", "membership_inactive", "max_devices"];

  if (definitivo.includes(motivo)) {
    borrarDatosAntiguos();
    notificar();
  }
}

export async function revalidarLicencia() {
  if (leerSesion()) {
    await comprobarSesion();
  } else {
    await revalidarAntigua();
  }
}

// ───────────── Arranque ─────────────
let servicioIniciado = false;
let ultimaComprobacion = 0;

async function comprobarSiToca(forzar = false) {
  if (
    !forzar &&
    Date.now() - ultimaComprobacion < ESPERA_MINIMA_ENTRE_COMPROBACIONES_MS
  ) {
    return;
  }

  ultimaComprobacion = Date.now();
  await revalidarLicencia();
}

export function iniciarServicioLicencia() {
  // Con todo abierto y sin login de prueba no hay cuentas: no se llama al servidor.
  if (!MOSTRAR_LOGIN) return;
  if (servicioIniciado) return;

  servicioIniciado = true;

  if (esElectron()) {
    window.marcstudy?.onAuthCallback?.((datos) =>
      procesarRetornoNativo(datos)
    );
  } else if (esAndroidNativo()) {
    import("@capacitor/app")
      .then(async ({ App }) => {
        const alRecibir = (url) => {
          if (typeof url !== "string" || !url.startsWith(SCHEME_ANDROID)) return;

          try {
            procesarRetornoNativo(
              Object.fromEntries(new URL(url).searchParams)
            );
          } catch {
            /* enlace mal formado */
          }
        };

        App.addListener("appUrlOpen", ({ url }) => alRecibir(url));

        const inicial = await App.getLaunchUrl?.();

        if (inicial?.url) alRecibir(inicial.url);
      })
      .catch(() => {});
  }

  comprobarSiToca(true);

  setInterval(() => comprobarSiToca(), INTERVALO_COMPROBACION_MS);

  if (typeof document !== "undefined") {
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible") comprobarSiToca();
    });
  }
}
// Compra con Culqi: el servidor crea la compra para la sesión actual y devuelve
// la página de pago (checkout_url). La abrimos en el navegador del sistema.
// La compra con Culqi es solo para el APK. En el EXE (Microsoft Store) la compra
// será con la tienda, y en la web no se vende.
export function puedeComprarConCulqi() {
  return esAndroidNativo();
}

export async function comprarLicencia() {
  if (!puedeComprarConCulqi()) return { ok: false, motivo: "solo_apk" };

  const nativo = !esElectron() && !!globalThis.Capacitor?.isNativePlatform?.();
  // En la web, el navegador bloquea las ventanas que se abren después de esperar
  // al servidor. Por eso se abre una ventana vacía primero y luego se le pone la URL.
  const ventana = !esElectron() && !nativo ? window.open("", "_blank") : null;

  const r = await conSesion("/purchase/create", {
    metodo: "POST",
    cuerpo: { provider: "culqi" },
  });

  if (!r.ok) {
    ventana?.close();
    return { ok: false, motivo: r.error === "sin_sesion" ? "no_sesion" : r.error };
  }

  const url = r.datos?.checkout_url;
  if (!url) {
    ventana?.close();
    return { ok: false, motivo: "sin_url" };
  }

  try {
    if (nativo) {
      const { Browser } = await import("@capacitor/browser");
      await Browser.open({ url });
    } else if (ventana) {
      ventana.location.href = url;
    } else {
      window.open(url, "_blank");
    }
  } catch {
    return { ok: false, motivo: "no_abre" };
  }

  return { ok: true };
}