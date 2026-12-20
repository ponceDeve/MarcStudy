import { useEffect, useSyncExternalStore } from "react";
import { iniciarAvisosEscritorio } from "../utils/notificacionesEscritorio";
import AvisoApp from "./AvisoApp";
import ActivarLicenciaModal from "./ActivarLicenciaModal";
import MusicaModal from "./MusicaModal";
import Modal from "./Modal";
import {
  useAvisoApp,
  cerrarAvisoApp,
  useActivacionAbierta,
  cerrarActivacion,
} from "../lib/limitesWeb";
import {
  iniciarServicioLicencia,
  suscribir,
  leerEstado,
  descartarMotivoCierre,
} from "../lib/licencia";
import { activarClicsSecretos } from "../lib/descargaOculta";

const MOTIVOS_CIERRE = {
  session_replaced:
    "Tu cuenta se abrió en otro dispositivo, así que esta sesión se cerró. Solo se permite una sesión activa a la vez.",
  session_compromised: "Por seguridad se cerró tu sesión. Inicia sesión de nuevo con Google.",
  session_expired: "Tu sesión caducó. Inicia sesión de nuevo con Google.",
  session_revoked: "Tu sesión fue cerrada. Inicia sesión de nuevo con Google.",
  account_suspended: "Esta cuenta está suspendida. Escríbenos si crees que es un error.",
};

// Se monta una sola vez en App.jsx. Dibuja el aviso de "solo en la app con
// licencia", la pantalla de cuenta y licencia, y el aviso de sesión cerrada. Al
// abrir la app, y cada pocos minutos, comprueba con el servidor que la sesión
// siga siendo la vigente.
export default function AvisoAppGlobal() {
  const texto = useAvisoApp();
  const activacion = useActivacionAbierta();
  const { motivoCierre } = useSyncExternalStore(suscribir, leerEstado);

  useEffect(() => {
    iniciarServicioLicencia();
    const quitarClics = activarClicsSecretos();
    const detenerAvisos = iniciarAvisosEscritorio();
    return () => {
      quitarClics();
      detenerAvisos();
    };
  }, []);

  function entendido() {
    descartarMotivoCierre();
    window.location.reload(); // la app vuelve a su modo sin licencia
  }

  return (
    <>
      <AvisoApp
        open={!!texto}
        onClose={cerrarAvisoApp}
        titulo="Disponible en la app"
        texto={texto || ""}
      />
      <ActivarLicenciaModal open={activacion} onClose={cerrarActivacion} />
      <MusicaModal />
      <Modal open={!!MOTIVOS_CIERRE[motivoCierre]} onClose={entendido}>
        <div className="duelo-modal">
          <h3 className="duelo-titulo">Sesión cerrada</h3>
          <p className="duelo-ayuda">{MOTIVOS_CIERRE[motivoCierre]}</p>
          <div className="duelo-opciones">
            <button type="button" className="duelo-btn duelo-btn--primary" onClick={entendido}>
              Entendido
            </button>
          </div>
        </div>
      </Modal>
    </>
  );
}
