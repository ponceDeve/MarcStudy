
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
import CuentaGoogle, { CerrarSesionGoogle } from "./CuentaGoogle";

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
  const [nombreModificado, setNombreModificado] = useState(false);

  const inputFotoRef = useRef(null);
  const cardRef = useRef(null);
  const inputNombreRef = useRef(null);

  useSyncExternalStore(suscribir, leerEstado);

  useEffect(() => {
    if (open) {
      setNombre(nombreActual);
      setFoto(fotoActual);
      setVerAvatares(false);
      setNombreModificado(false);
    }
  }, [open, nombreActual, fotoActual]);

  // Foco al nombre al abrir y de vuelta a donde estaba al cerrar.
  useEffect(() => {
    if (!open) return undefined;
    const anterior = document.activeElement;
    inputNombreRef.current?.focus();
    return () => anterior?.focus?.();
  }, [open]);

  if (!open) return null;

  // Escape cierra (o vuelve de los avatares) y Tab no sale de la ventana.
  function alPulsarTecla(e) {
    if (e.key === "Escape") {
      e.stopPropagation();
      if (verAvatares) setVerAvatares(false);
      else onCancelar();
      return;
    }

    if (e.key !== "Tab") return;

    const lista = [
      ...cardRef.current.querySelectorAll("button:not(:disabled), input, a[href]"),
    ].filter((el) => el.offsetParent !== null);

    const primero = lista[0];
    const ultimo = lista[lista.length - 1];
    const activo = document.activeElement;

    if (e.shiftKey && (activo === primero || activo === cardRef.current)) {
      e.preventDefault();
      ultimo?.focus();
    } else if (!e.shiftKey && activo === ultimo) {
      e.preventDefault();
      primero?.focus();
    }
  }

  const conAvatares = APP_PAGO && tieneLicencia();

  const elegirImagen = () =>
    conAvatares ? setVerAvatares((v) => !v) : inputFotoRef.current?.click();

  const sinNombre = !nombre.trim();
  const mostrarError = nombreModificado && sinNombre;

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
      <div
        ref={cardRef}
        className="welcome-card editar-nombre-card"
        role="dialog"
        aria-modal="true"
        aria-label="Editar perfil"
        tabIndex={-1}
        onKeyDown={alPulsarTecla}
      >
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
            <header className="editar-nombre-cabecera">
              <h2 className="welcome-titulo">Editar nombre</h2>

              {onAyuda && (
                <button
                  type="button"
                  className="editar-nombre-ayuda"
                  onClick={onAyuda}
                  aria-label="Ayuda para editar tu perfil"
                  title="Ayuda"
                >
                  <i className="fa-solid fa-circle-question" aria-hidden="true" />
                </button>
              )}
            </header>

            <div className="editar-nombre-perfil">
              <button
                type="button"
                className="editar-nombre-foto"
                onClick={elegirImagen}
                aria-expanded={conAvatares ? verAvatares : undefined}
                aria-label={conAvatares ? "Elegir foto o avatar" : "Elegir foto"}
                title={conAvatares ? "Elegir foto o avatar" : "Elegir foto"}
              >
                <span className="editar-nombre-foto__mask">
                  {fotoVisible ? (
                    <img
                      src={fotoVisible}
                      alt="Tu foto"
                      className="editar-nombre-foto__img"
                    />
                  ) : (
                    <i className="fa-solid fa-user" aria-hidden="true" />
                  )}
                </span>

                <span className="editar-nombre-foto__lapiz">
                  <i className="fa-solid fa-pen" aria-hidden="true" />
                </span>
              </button>

              <div className="editar-nombre-perfil__texto">
                <span className="editar-nombre-etiqueta">Foto de perfil</span>

                <div className="editar-nombre-perfil__acciones">
                  <button
                    type="button"
                    className="editar-nombre-enlace"
                    onClick={elegirImagen}
                  >
                    {fotoVisible ? "Cambiar foto" : "Subir foto"}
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
                </div>
              </div>
            </div>

            <label
              className="editar-nombre-etiqueta"
              htmlFor="apodo-jugador-marcstudy"
            >
              Nombre público
            </label>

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
              ref={inputNombreRef}
              aria-invalid={mostrarError}
              aria-describedby="editar-nombre-ayudita"
              maxLength={30}
              value={nombre}
              onChange={(e) => {
                const valor = e.target.value
                  .replace(/[^a-zA-ZáéíóúÁÉÍÓÚñÑüÜ\s]/g, "")
                  .toUpperCase();

                setNombre(valor);
                setNombreModificado(true);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  guardar();
                }
              }}
              placeholder="TU NOMBRE..."
              className="welcome-input"
            />

            <p
              id="editar-nombre-ayudita"
              className={`editar-nombre-pista${mostrarError ? " is-error" : ""}`}
              aria-live="polite"
            >
              <span>
                {mostrarError
                  ? "Escribe tu nombre para guardar."
                  : "Solo letras."}
              </span>

              <span>{nombre.length}/30</span>
            </p>

            <CuentaGoogle />

            {/* ACCIONES DE CUENTA Y LICENCIA */}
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
                type="button"
                className="welcome-btn is-back"
                onClick={onCancelar}
              >
                Cancelar
              </button>

              <button
                type="button"
                className="welcome-btn is-next btn-primary"
                onClick={guardar}
                disabled={!nombre.trim()}
              >
                Guardar
              </button>
            </div>

            <CerrarSesionGoogle />
          </>
        )}
      </div>
    </div>
  );
}
