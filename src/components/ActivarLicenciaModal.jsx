import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import Modal from "./Modal";
import BotonGoogle from "./BotonGoogle";
import {
  activarLicencia,
  comprarLicencia,
  puedeComprarConCulqi,
  cerrarSesion,
  cancelarInicioNativo,
  limpiarError,
  suscribir,
  leerEstado,
} from "../lib/licencia";

const MENSAJES = {
  no_sesion: "Inicia sesión con Google para comprar.",
  sin_url: "No se pudo preparar el pago. Inténtalo de nuevo.",
  no_abre: "No se pudo abrir la página de pago.",
  invalid_key: "No encontramos esa clave. Revisa que esté completa.",
  membership_inactive: "Esa licencia ya no está activa.",
  key_already_claimed: "Esa clave ya está vinculada a otra cuenta.",
  license_blocked: "La licencia de esta cuenta está suspendida. Escríbenos para revisarlo.",
  account_suspended: "Esta cuenta está suspendida. Escríbenos si crees que es un error.",
  invalid_token: "No pudimos verificar tu cuenta de Google. Intenta de nuevo.",
  invalid_nonce: "El inicio de sesión caducó. Intenta de nuevo.",
  invalid_code: "El inicio de sesión no se pudo completar. Intenta de nuevo.",
  flujo_expirado: "Pasó demasiado tiempo. Inicia sesión de nuevo.",
  access_denied: "Cancelaste el inicio de sesión.",
  rate_limited: "Demasiados intentos. Espera un minuto e intenta de nuevo.",
  google_not_configured: "El inicio de sesión todavía no está disponible.",
  red: "No hay conexión con el servidor. Revisa tu internet.",
  sin_servidor: "El inicio de sesión todavía no está disponible.",
  no_sesion: "Tu sesión se cerró. Inicia sesión de nuevo.",
  error: "No se pudo completar. Intenta de nuevo en un momento.",
};

const MOTIVOS_CIERRE = {
  session_replaced:
    "Tu cuenta se abrió en otro dispositivo, así que esta sesión se cerró. Solo se permite una sesión activa a la vez.",
  session_compromised: "Por seguridad se cerró tu sesión. Inicia sesión de nuevo.",
  session_expired: "Tu sesión caducó. Inicia sesión de nuevo.",
  session_revoked: "Tu sesión fue cerrada. Inicia sesión de nuevo.",
  account_suspended: "Esta cuenta está suspendida. Escríbenos si crees que es un error.",
};

// Pantalla de cuenta y licencia: inicio de sesión con Google y, para quien compró
// antes, vincular la clave anterior a su cuenta.
export default function ActivarLicenciaModal({ open, onClose }) {
  const est = useSyncExternalStore(suscribir, leerEstado);
  const [clave, setClave] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState("");
  const activaAlAbrir = useRef(false);

  useEffect(() => {
    if (open) {
      activaAlAbrir.current = leerEstado().activa;
      setClave("");
      setError("");
      limpiarError();
    }
  }, [open]);

  async function vincular() {
    const limpia = clave.trim();
    if (!limpia) {
      setError("Escribe tu clave.");
      return;
    }
    setOcupado(true);
    setError("");
    const resultado = await activarLicencia(limpia);
    setOcupado(false);
    if (!resultado.ok) setError(MENSAJES[resultado.motivo] || MENSAJES.error);
  }

  async function comprar() {
    setOcupado(true);
    setError("");
    const resultado = await comprarLicencia();
    setOcupado(false);
    if (!resultado.ok) setError(MENSAJES[resultado.motivo] || MENSAJES.error);
  }

  async function salir() {
    setOcupado(true);
    await cerrarSesion();
    window.location.reload();
  }

  function cerrar() {
    if (est.fase === "esperando") cancelarInicioNativo();
    onClose();
  }

  const mensajeError = error || (est.error && (MENSAJES[est.error] || MENSAJES.error)) || "";
  let contenido;

  if (est.activa && !activaAlAbrir.current) {
    contenido = (
      <>
        <h3 className="duelo-titulo">Licencia activada</h3>
        <p className="duelo-ayuda">
          Ya puedes usar toda la app sin límites. Gracias por apoyar el proyecto.
        </p>
        <div className="duelo-opciones">
          <button
            type="button"
            className="duelo-btn duelo-btn--primary"
            onClick={() => window.location.reload()}
          >
            Listo
          </button>
        </div>
      </>
    );
  } else if (est.fase === "esperando") {
    contenido = (
      <>
        <h3 className="duelo-titulo">Continúa en tu navegador</h3>
        <p className="duelo-ayuda">
          Termina el inicio de sesión con Google en el navegador y vuelve a la app.
        </p>
        <div className="duelo-opciones">
          <button type="button" className="duelo-btn duelo-btn--volver" onClick={cancelarInicioNativo}>
            Cancelar
          </button>
        </div>
      </>
    );
  } else if (est.fase === "validando" || ocupado) {
    contenido = (
      <>
        <h3 className="duelo-titulo">Comprobando…</h3>
        <p className="duelo-ayuda">Un momento, estamos verificando tu cuenta.</p>
      </>
    );
  } else if (!est.sesion) {
    contenido = (
      <>
        <h3 className="duelo-titulo">Iniciar sesión</h3>
        <p className="duelo-ayuda">
          Inicia sesión con tu cuenta de Google. Tu licencia queda ligada a tu cuenta y solo puedes
          tenerla abierta en un dispositivo a la vez.
        </p>
        {MOTIVOS_CIERRE[est.motivoCierre] && (
          <p className="duelo-error">{MOTIVOS_CIERRE[est.motivoCierre]}</p>
        )}
        <div className="duelo-opciones">
          <BotonGoogle />
          <button type="button" className="duelo-btn duelo-btn--volver" onClick={cerrar}>
            Cancelar
          </button>
        </div>
        {mensajeError && <p className="duelo-error">{mensajeError}</p>}
      </>
    );
  } else if (est.activa) {
    contenido = (
      <>
        <h3 className="duelo-titulo">Licencia activa</h3>
        <p className="duelo-ayuda">Cuenta: {est.sesion.email}</p>
        <div className="duelo-opciones">
          <button type="button" className="duelo-btn duelo-btn--primary" onClick={cerrar}>
            Listo
          </button>
          <button type="button" className="duelo-btn" onClick={salir}>
            Cerrar sesión
          </button>
        </div>
      </>
    );
  } else {
    contenido = (
      <>
        <h3 className="duelo-titulo">Esta cuenta no tiene licencia</h3>
        <p className="duelo-ayuda">
          La cuenta {est.sesion.email} todavía no tiene una licencia activa. Si compraste antes,
          escribe tu clave anterior para vincularla a esta cuenta.
        </p>
        <input
          className="duelo-input"
          value={clave}
          onChange={(e) => setClave(e.target.value)}
          placeholder="Tu clave anterior"
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
        />
        <div className="duelo-opciones">
          <button type="button" className="duelo-btn duelo-btn--primary" onClick={vincular}>
            Vincular clave
          </button>
          {puedeComprarConCulqi() && (
            <button type="button" className="duelo-btn" onClick={comprar}>
              Comprar licencia
            </button>
          )}
          <button type="button" className="duelo-btn" onClick={salir}>
            Cerrar sesión
          </button>
          <button type="button" className="duelo-btn duelo-btn--volver" onClick={cerrar}>
            Cancelar
          </button>
        </div>
        {mensajeError && <p className="duelo-error">{mensajeError}</p>}
      </>
    );
  }

  return (
    <Modal open={open} onClose={cerrar}>
      <div className="duelo-modal">{contenido}</div>
    </Modal>
  );
}