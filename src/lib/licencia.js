// Licencia de la app (APK y EXE). La clave se entrega al comprar y la valida
// un servidor de licencias; aquí solo se guarda lo que ya se validó.
import { URL_SERVIDOR, EXIGIR_LICENCIA } from "./configTienda";

const CLAVE_DATOS = "licencia_datos";
const CLAVE_ID = "licencia_idDispositivo";
const DIAS_PARA_REVISAR = 7;

function leerDatos() {
  try {
    const datos = JSON.parse(localStorage.getItem(CLAVE_DATOS) || "null");
    return datos && typeof datos.clave === "string" ? datos : null;
  } catch {
    return null;
  }
}

function guardarDatos(datos) {
  try {
    localStorage.setItem(CLAVE_DATOS, JSON.stringify(datos));
  } catch {
    /* sin almacenamiento: la licencia no se podrá recordar */
  }
}

function borrarDatos() {
  try {
    localStorage.removeItem(CLAVE_DATOS);
  } catch {
    /* nada que borrar */
  }
}

// Identificador de este dispositivo: se crea una vez y se recuerda. Si se
// reinstala la app, se crea otro y cuenta como un dispositivo nuevo.
export function idDispositivo() {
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

export function tieneLicencia() {
  // En modo de prueba (EXIGIR_LICENCIA = false) no se pide clave.
  if (!EXIGIR_LICENCIA) return true;
  return !!leerDatos();
}

// Pregunta al servidor si la clave es válida para este dispositivo.
// Devuelve { valid, reason }.
async function consultar(clave) {
  if (!URL_SERVIDOR) return { valid: false, reason: "sin_servidor" };
  try {
    const respuesta = await fetch(`${URL_SERVIDOR.replace(/\/$/, "")}/validar`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ clave, hwid: idDispositivo() }),
    });
    const datos = await respuesta.json();
    return { valid: !!datos.valid, reason: datos.reason };
  } catch {
    return { valid: false, reason: "red" };
  }
}

// Activa la licencia con la clave que escribió la persona.
export async function activarLicencia(clave) {
  const resultado = await consultar(clave);
  if (resultado.valid) {
    guardarDatos({ clave, validadaEn: Date.now() });
    return { ok: true };
  }
  return { ok: false, motivo: resultado.reason || "error" };
}

// Al abrir la app: si pasó una semana desde la última revisión, vuelve a
// preguntar. Si el servidor dice que ya no vale (por ejemplo, reembolso), la quita.
// Sin internet o con el servidor caído no se quita nada.
export async function revalidarLicencia() {
  const datos = leerDatos();
  if (!datos) return;
  const dias = (Date.now() - (datos.validadaEn || 0)) / 86400000;
  if (dias < DIAS_PARA_REVISAR) return;

  const resultado = await consultar(datos.clave);
  if (resultado.valid) {
    guardarDatos({ ...datos, validadaEn: Date.now() });
    return;
  }
  const fallaTemporal = ["red", "sin_servidor", "error"];
  if (!fallaTemporal.includes(resultado.reason)) borrarDatos();
}
