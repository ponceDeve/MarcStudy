import { useEffect, useState } from "react";
import Modal from "./Modal";
import TutorialModal from "./TutorialModal";
import DueloPartida from "./DueloPartida";
import {
  crearSala,
  unirseSala,
  escucharSala,
  iniciarPartida,
  terminarPartida,
  uidActual,
} from "../lib/duelo";
import { resolverFoto } from "../lib/avatares";
import {
  hayCupo,
  yaContada,
  registrarPartida,
  partidasRestantes,
  LIMITE_WEB,
} from "../lib/limiteDuelo";
import { esAppInstalada } from "../lib/limitesWeb";
import AccionesApp, { hayCaminoApp, fraseInvitacion } from "./AccionesApp";

// Perfil del jugador: mismos datos que usa la app (nombre y foto de Mi Estudio).
function leerPerfil() {
  const leer = (clave) => {
    try {
      const raw = localStorage.getItem(clave);
      return raw !== null ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  };
  return {
    nombre: leer("miEstudio_nombreUsuario") || "Jugador",
    foto: leer("miEstudio_fotoUsuario") || null,
  };
}

function Perfil({ jugador, color }) {
  const foto = jugador?.foto ? resolverFoto(jugador.foto) : null;
  return (
    <div className={`duelo-perfil duelo-perfil--${color}`}>
      <div className="duelo-avatar">
        {foto ? (
          <img src={foto} alt="" />
        ) : (
          <i className="fa-solid fa-user" />
        )}
      </div>
      <span className="duelo-perfil__nombre">
        {jugador?.nombre || "Esperando…"}
      </span>
    </div>
  );
}

// tema = { curso, tema, archivo } del tema que se está estudiando
export default function DueloModal({
  open,
  onClose,
  onSolo,
  tema,
  vistaInicial = "elegir",
}) {
  const [vista, setVista] = useState(vistaInicial); // elegir | menu | unirse | sala
  const [codigo, setCodigo] = useState("");
  const [entrada, setEntrada] = useState("");
  const [sala, setSala] = useState(null);
  const [uid, setUid] = useState(null);
  const [error, setError] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [copiado, setCopiado] = useState(false);
  const [enPartida, setEnPartida] = useState(false);
  const [tutorialAbierto, setTutorialAbierto] = useState(false);

  // Al cerrar el modal (sin partida), vuelve al inicio
  useEffect(() => {
    if (open) return;
    if (enPartida) return;
    setVista(vistaInicial);
    setCodigo("");
    setEntrada("");
    setSala(null);
    setError("");
  }, [open, enPartida, vistaInicial]);

  useEffect(() => {
    uidActual().then(setUid).catch(() => {});
  }, []);

  // Mientras estás en la sala, escucha sus cambios en vivo
  useEffect(() => {
    if (!codigo) return undefined;
    return escucharSala(codigo, (datos) => setSala(datos));
  }, [codigo]);

  // Cuando el creador empieza, ambos pasan a la pantalla del duelo
  // También se cuenta la partida para el límite de la versión web.
  useEffect(() => {
    if (sala?.estado === "jugando") {
      registrarPartida(codigo);
      setEnPartida(true);
    }
  }, [sala, codigo]);

  async function crear() {
    if (!hayCupo()) {
      setVista("limite");
      return;
    }
    setOcupado(true);
    setError("");
    try {
      const nuevo = await crearSala({
        curso: tema.curso,
        tema: tema.tema,
        archivo: tema.archivo,
        totalPreguntas: 20,
        perfil: leerPerfil(),
      });
      setCodigo(nuevo);
      setVista("sala");
    } catch (e) {
      setError(e.message);
    } finally {
      setOcupado(false);
    }
  }

  async function unirse() {
    const c = entrada.trim().toUpperCase();
    if (c.length !== 6) {
      setError("El código tiene 6 letras.");
      return;
    }
    // Volver a entrar a una partida ya contada no gasta cupo.
    if (!hayCupo() && !yaContada(c)) {
      setVista("limite");
      return;
    }
    setOcupado(true);
    setError("");
    try {
      await unirseSala(c, { perfil: leerPerfil() });
      setCodigo(c);
      setVista("sala");
    } catch (e) {
      setError(e.message);
    } finally {
      setOcupado(false);
    }
  }

  async function empezar() {
    setOcupado(true);
    setError("");
    try {
      await iniciarPartida(codigo);
    } catch (e) {
      setError(e.message);
    } finally {
      setOcupado(false);
    }
  }

  // En la sala de espera solo se cierra la sala.
  async function salirDeSala() {
    if (codigo) {
      try {
        await terminarPartida(codigo);
      } catch {
        /* la sala ya estaba cerrada */
      }
    }
    setCodigo("");
    setSala(null);
    setVista(vistaInicial === "unirse" ? "unirse" : "menu");
  }

  function cerrarPartida() {
    setEnPartida(false);
    setCodigo("");
    setSala(null);
    setVista(vistaInicial);
    onClose();
  }

  async function copiarCodigo() {
    try {
      await navigator.clipboard.writeText(codigo);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 1500);
    } catch {
      /* sin permiso de portapapeles: el código se ve igual en pantalla */
    }
  }

  // Durante la partida, la pantalla del duelo ocupa todo
  if (enPartida && codigo && sala && uid) {
    return (
      <DueloPartida codigo={codigo} sala={sala} uid={uid} onCerrar={cerrarPartida} />
    );
  }

  const creadorUid = sala?.meta?.creador;
  const soyCreador = !!uid && creadorUid === uid;
  const jugadores = sala?.jugadores || {};
  const perfilCreador = creadorUid ? jugadores[creadorUid] : null;
  const perfilInvitado = sala?.invitado ? jugadores[sala.invitado] : null;
  const salaCerrada = sala?.estado === "terminada";
  const restantes = partidasRestantes();

  let ayuda = "";
  if (salaCerrada) ayuda = "Esta sala ya no está disponible.";
  else if (soyCreador) ayuda = perfilInvitado ? "Tu rival está listo." : "Pásale el código a tu rival.";
  else ayuda = "Esperando a que el creador empiece…";

  return (
    <Modal open={open} onClose={onClose}>
      <div className="duelo-modal">
        {vista !== "limite" && (
          <button
            type="button"
            className="duelo-tutorial-btn"
            onClick={() => setTutorialAbierto(true)}
            aria-label="Ver tutorial del duelo"
            title="Ayuda"
          >
            <i className="bi bi-question-circle" />
          </button>
        )}
        {tutorialAbierto && (
          <TutorialModal id="duelo" onCerrar={() => setTutorialAbierto(false)} />
        )}

        {vista === "elegir" && (
          <>
            <h3 className="duelo-titulo">¿Cómo quieres jugar?</h3>
            <div className="duelo-opciones">
              <button type="button" className="duelo-btn duelo-btn--solo" onClick={onSolo}>
                <i className="bi bi-person" /> Solo
              </button>
              <button type="button" className="duelo-btn duelo-btn--primary duelo-btn--multi" onClick={() => setVista("menu")}>
                <i className="bi bi-people" /> Multijugador
              </button>
            </div>
          </>
        )}

        {vista === "menu" && (
          <>
            <h3 className="duelo-titulo">Multijugador</h3>
            {restantes !== Infinity && (
              <p className="duelo-ayuda">
                Partidas que te quedan: {restantes} de {LIMITE_WEB}
              </p>
            )}
            <div className="duelo-opciones">
              <button type="button" className="duelo-btn duelo-btn--primary" onClick={crear} disabled={ocupado}>
                Crear sala
              </button>
            </div>
            <div className="duelo-opciones">
              <button type="button" className="duelo-btn duelo-btn--volver" onClick={() => setVista("elegir")}>
                Volver
              </button>
            </div>
          </>
        )}

        {vista === "unirse" && (
          <>
            <h3 className="duelo-titulo">Escribe el código</h3>
            <input
              className="duelo-input"
              value={entrada}
              maxLength={6}
              autoCapitalize="characters"
              onChange={(e) => setEntrada(e.target.value.toUpperCase())}
              placeholder="ABC123"
            />
            <div className="duelo-opciones">
              <button type="button" className="duelo-btn duelo-btn--primary" onClick={unirse} disabled={ocupado}>
                Entrar
              </button>
              <button type="button" className="duelo-btn duelo-btn--volver" onClick={() => {
                  setError("");
                  if (vistaInicial === "unirse") onClose();
                  else setVista("menu");
                }}>
                Volver
              </button>
            </div>
          </>
        )}

        {vista === "sala" && (
          <>
            <h3 className="duelo-titulo">{salaCerrada ? "Sala cerrada" : "Sala de espera"}</h3>
            {!salaCerrada && (
              <button type="button" className="duelo-codigo" onClick={copiarCodigo}>
                {codigo} <i className={copiado ? "bi bi-check2" : "bi bi-copy"} />
              </button>
            )}
            <div className="duelo-lobby">
              <Perfil jugador={perfilCreador} color="naranja" />
              <span className="duelo-vs">vs</span>
              <Perfil jugador={perfilInvitado} color="morado" />
            </div>
            <p className="duelo-ayuda">{ayuda}</p>
            <div className="duelo-opciones">
              {soyCreador && !salaCerrada && (
                <button type="button" className="duelo-btn duelo-btn--primary" onClick={empezar} disabled={!perfilInvitado || ocupado}>
                  Empezar
                </button>
              )}
              {!salaCerrada && (
                <button type="button" className="duelo-btn" onClick={salirDeSala}>
                  Salir de la sala
                </button>
              )}
              {salaCerrada && (
                <button type="button" className="duelo-btn duelo-btn--volver" onClick={() => { setCodigo(""); setSala(null); setVista("menu"); }}>
                  Volver
                </button>
              )}
            </div>
          </>
        )}

        {vista === "limite" && (
          <>
            <h3 className="duelo-titulo">Llegaste al límite</h3>
            <p className="duelo-ayuda">
              {esAppInstalada() ? "En la versión de prueba" : "En la web"} puedes jugar{" "}
              {LIMITE_WEB} partidas multijugador.
              {hayCaminoApp() && fraseInvitacion()}
            </p>
            <AccionesApp onVolver={() => setVista("elegir")} />
          </>
        )}

        {error && <p className="duelo-error">{error}</p>}
      </div>
    </Modal>
  );
}