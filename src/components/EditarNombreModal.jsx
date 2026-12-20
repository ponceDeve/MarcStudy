import { useState, useEffect, useRef, useSyncExternalStore } from "react";
import { Link } from "react-router-dom";
import { comprimirFotoUsuario } from "../utils/imagen";
import {
  listaAvatares,
  resolverFoto,
  urlAvatar,
  valorAvatar,
} from "../lib/avatares";
import { APP_PAGO } from "../lib/plataforma";
import {
  tieneLicencia,
  suscribir,
  leerEstado,
  puedeComprarConCulqi,
} from "../lib/licencia";
import { MOSTRAR_LOGIN } from "../lib/configTienda";
import BotonGoogle from "./BotonGoogle";

export default function EditarNombreModal({
  open,
  nombreActual = "",
  fotoActual = null,
  onGuardar,
  onCancelar,
  onAyuda,
}) {
  const [nombre, setNombre] = useState(nombreActual);
  const [foto, setFoto] = useState(fotoActual);
  const [verAvatares, setVerAvatares] = useState(false);
  const inputFotoRef = useRef(null);

  useSyncExternalStore(suscribir, leerEstado);

  useEffect(() => {
    if (open) {
      setNombre(nombreActual);
      setFoto(fotoActual);
      setVerAvatares(false);
    }
  }, [open, nombreActual, fotoActual]);

  if (!open) return null;

  function guardar() {
    const limpio = nombre.trim();
    if (!limpio) return;
    onGuardar(limpio, foto);
  }

  async function elegirFoto(e) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    try {
      const comprimida = await comprimirFotoUsuario(file);
      setFoto(comprimida);
      setVerAvatares(false);
    } catch {
      // Si falla la compresión, no se cambia la foto.
    }
  }

  const fotoVisible = resolverFoto(foto);

  return (
    <div className="welcome-overlay editar-nombre-overlay">
      <div className="welcome-card editar-nombre-card">
        <input
          ref={inputFotoRef}
          type="file"
          accept="image/*"
          onChange={elegirFoto}
          style={{ display: "none" }}
        />

        {(APP_PAGO && tieneLicencia()) && verAvatares ? (
          <div className="avatar-vista">
            <button
              type="button"
              className="avatar-vista__atras"
              onClick={() => setVerAvatares(false)}
              aria-label="Volver"
              title="Volver"
            >
              <i className="fa-solid fa-arrow-left" />
            </button>

            <div
              className="avatar-picker"
              role="radiogroup"
              aria-label="Elige un avatar"
            >
              <button
                type="button"
                className="avatar-picker__item avatar-picker__item--subir"
                onClick={() => inputFotoRef.current?.click()}
                aria-label="Subir mi propia foto"
                title="Subir mi propia foto"
              >
                <i className="fa-solid fa-plus" />
              </button>

              {listaAvatares().map((id) => {
                const valor = valorAvatar(id);
                const activo = foto === valor;

                return (
                  <button
                    key={id}
                    type="button"
                    role="radio"
                    aria-checked={activo}
                    className={`avatar-picker__item${activo ? " is-active" : ""}`}
                    onClick={() => {
                      setFoto(valor);
                      setVerAvatares(false);
                    }}
                  >
                    <img
                      src={urlAvatar(id)}
                      alt={`Avatar ${id}`}
                      loading="lazy"
                      draggable={false}
                    />
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          <>
            <button
              type="button"
              className="editar-nombre-foto"
              onClick={() =>
                (APP_PAGO && tieneLicencia())
                  ? setVerAvatares((v) => !v)
                  : inputFotoRef.current?.click()
              }
              aria-expanded={
                (APP_PAGO && tieneLicencia()) ? verAvatares : undefined
              }
              title={
                (APP_PAGO && tieneLicencia())
                  ? "Elegir foto o avatar"
                  : "Elegir foto"
              }
            >
              <span className="editar-nombre-foto__mask">
                {fotoVisible ? (
                  <img
                    src={fotoVisible}
                    alt="Tu foto"
                    className="editar-nombre-foto__img"
                  />
                ) : (
                  <i className="fa-solid fa-user" />
                )}
              </span>

              <span className="editar-nombre-foto__lapiz">
                <i className="fa-solid fa-plus" />
              </span>
            </button>

            {fotoVisible && (
              <button
                type="button"
                className="editar-nombre-foto__quitar"
                onClick={() => setFoto(null)}
              >
                Quitar foto
              </button>
            )}

            {onAyuda && (
              <button
                type="button"
                className="editar-nombre-ayuda"
                onClick={onAyuda}
                aria-label="Ayuda para editar tu perfil"
                title="Ayuda"
              >
                <i className="fa-solid fa-circle-question" />
              </button>
            )}

            <h2 className="welcome-titulo">Editar nombre</h2>

            <input
              type="text"
              name="apodo-jugador-marcstudy"
              id="apodo-jugador-marcstudy"
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="characters"
              spellCheck={false}
              data-lpignore="true"
              data-1p-ignore="true"
              data-form-type="other"
              autoFocus
              maxLength={30}
              value={nombre}
              onChange={(e) => {
                const valor = e.target.value
                  .replace(/[^a-zA-ZáéíóúÁÉÍÓÚñÑüÜ\s]/g, "")
                  .toUpperCase();
                setNombre(valor);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") guardar();
              }}
              placeholder="TU NOMBRE..."
              className="welcome-input"
            />

            {/* ACCIONES DE CUENTA Y LICENCIA (ocultas mientras todo está abierto) */}
            {MOSTRAR_LOGIN && (
              <div className="editar-nombre-apoyo">
                <div>
                  <BotonGoogle />
                </div>

                <div>
                  {puedeComprarConCulqi() && (
                    <Link
                      className="apoyo-link"
                      to="/licencia"
                      onClick={onCancelar}
                    >
                      <i className="fa-solid fa-lock-open" /> Comprar licencia
                    </Link>
                  )}
                </div>
              </div>
            )}

            {/* BOTONES DEL PERFIL */}
            <div className="welcome-nav">
              <button
                className="welcome-btn is-back"
                onClick={onCancelar}
              >
                Cancelar
              </button>

              <button
                className="welcome-btn is-next btn-primary"
                onClick={guardar}
                disabled={!nombre.trim()}
              >
                Guardar
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}