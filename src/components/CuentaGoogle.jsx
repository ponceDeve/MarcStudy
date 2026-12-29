import { useSyncExternalStore } from "react";
import {
  suscribirNube,
  leerNube,
  entrarConGoogle,
  salirDeGoogle,
  resolverConflicto,
} from "../lib/nube";
import { esAppInstalada } from "../lib/limitesWeb";
import "../styles/_apoyo.scss";

// Muestra solo el inicio del correo: jun…@gmail.com
const correoCorto = (correo = "") => {
  const [nombre, dominio] = correo.split("@");
  return dominio ? `${nombre.slice(0, 3)}…@${dominio}` : "";
};

// La cuenta se ofrece en la web y en Windows; en Android todavía no.
const sinCuenta = () => esAppInstalada() && !window.marcstudy?.loginGoogle;

// Arriba: botón para entrar, o la cuenta conectada.
export default function CuentaGoogle() {
  const { usuario, error } = useSyncExternalStore(suscribirNube, leerNube);
  if (sinCuenta()) return null;

  return (
    <div className="editar-nombre-apoyo">
      {usuario ? (
        <div className="cuenta-conectada">
          <i className="fa-solid fa-circle-check" aria-hidden="true" />
          <div>
            <span className="editar-nombre-etiqueta">Cuenta de Google vinculada</span>
            <span className="cuenta-conectada__correo">{correoCorto(usuario.email)}</span>
          </div>
        </div>
      ) : (
        <button type="button" className="btn-google" onClick={entrarConGoogle}>
          {/* Ícono oficial, servido por Google */}
          <img
            src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg"
            alt=""
            width="20"
            height="20"
          />
          Continuar con Google
        </button>
      )}
      {error && <p role="alert">{error}</p>}
    </div>
  );
}

// Abajo del todo: enlace discreto para salir.
export function CerrarSesionGoogle() {
  const { usuario } = useSyncExternalStore(suscribirNube, leerNube);
  if (!usuario || sinCuenta()) return null;

  return (
    <div className="editar-nombre-apoyo">
      <button type="button" className="apoyo-link" onClick={salirDeGoogle}>
        <i className="fa-solid fa-right-from-bracket" /> Cerrar sesión
      </button>
    </div>
  );
}

// Pregunta qué conservar cuando el equipo y la cuenta tienen avances distintos.
export function ConflictoNube() {
  const { conflicto } = useSyncExternalStore(suscribirNube, leerNube);
  if (!conflicto) return null;

  return (
    <div className="welcome-overlay conflicto-nube">
      <div className="welcome-card" role="dialog" aria-modal="true">
        <h2 className="welcome-titulo">¿Qué avance quieres conservar?</h2>
        <p>
          Tu cuenta tiene un avance guardado el {new Date(conflicto.marca).toLocaleString("es-PE")},
          distinto al de este equipo. El que no elijas se reemplaza.
        </p>
        <div className="welcome-nav">
          <button type="button" className="welcome-btn is-back" onClick={() => resolverConflicto(false)}>
            El de este equipo
          </button>
          <button type="button" className="welcome-btn is-next btn-primary" onClick={() => resolverConflicto(true)}>
            El de mi cuenta
          </button>
        </div>
      </div>
    </div>
  );
}