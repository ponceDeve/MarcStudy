import { useState, useMemo, useEffect, useRef } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import manifest from "../../data/manifest.json";
import { registrarCursoCompletado } from "../../lib/repasoStorage";
import { obtenerRecomendacionesHoy } from "../../lib/repasoRecomendado";
import { useLocalStorage } from "../../hooks/useLocalStorage";
import { useMusicaFondo } from "../../lib/musicaFondo";
import AppHeader from "../../components/AppHeader";
import { useFooterVisibility } from "../../context/FooterVisibilityContext";
import QuestionCard, { LeccionInglesa } from "./QuestionCard";
import InglesNivelView from "../../components/InglesNivelView";
import {
  cargarProgreso as cargarProgresoIngles,
  guardarProgreso as guardarProgresoIngles
} from "../../lib/inglesProgreso";
import TemaExamenView from "./TemaExamenView";
import ExplanationPanel from "./ExplanationPanel";
import GlossaryText from "./Glossarytext";
import { construirPromptExamen } from "../../lib/promptsRepaso";
import TopBar from "./TopBar";
import WelcomeSection from "./WelcomeSection";
import TheorySearchBar from "./TheorySearchBar";
import BuscadorTemaFlotante from "./BuscadorTemaFlotante";
import Hud from "./Hud";
import SeenQuestionsModal from "./SeenQuestionsModal";
import SearchModal from "../../components/SearchModal";
import { useAtajoBuscador } from "../../hooks/useAtajoBuscador";
import Modal from "../../components/Modal";
import ModoEstudioModal from "./ModoEstudioModal";
import PomodoroAlarmModal from "./PomodoroAlarmModal";
import TopicsModal from "./TopicsModal";
import ExercisesSection from "./ExercisesSection";
import DueloModal from "../../components/DueloModal";
import ConfirmacionSalida from "../../components/ConfirmacionSalida";
import { useBotonAtras } from "../../lib/botonAtras";
import CongratulationsAlert from "../../components/CongratulationsAlert";
import RendirseModal from "../../components/RendirseModal";
import {
  guardarRetorno,
  leerYLimpiarRetorno
} from "../../lib/pomodoroShared";
import { usePomodoro } from "../../context/PomodoroContext";
import { shuffle } from "../../lib/shuffle";
import { APP_PAGO } from "../../lib/plataforma";
import { tieneLicencia } from "../../lib/licencia";
import {
  calcularEstrellas,
  leerRegistroJuego,
  idsAcertadosDeTitulo,
  registrarAciertoJuego,
  borrarEstrellasJuego,
  guardarEstrellasExamen
} from "../../lib/estrellasJuego";
import SeleccionAreaModal from "../Examen/SeleccionAreaModal";
import "katex/dist/katex.min.css";

// Desplaza la página hasta un elemento con arranque y frenado graduales.
// El "smooth" del navegador no permite elegir la duración.
function desplazarSuave(elemento, duracion = 1400) {
  if (!elemento) return;

  const margen = parseFloat(getComputedStyle(elemento).scrollMarginTop) || 0;
  const inicio = window.scrollY;
  const maximo = document.documentElement.scrollHeight - window.innerHeight;
  const destino = Math.min(
    Math.max(inicio + elemento.getBoundingClientRect().top - margen, 0),
    maximo
  );

  // "instant" evita que el scroll-behavior: smooth del html frene cada paso
  const ir = (top) => window.scrollTo({ top, behavior: "instant" });

  const eventos = ["wheel", "touchstart", "mousedown", "keydown"];
  let cuadro;
  let comienzo;

  // Si el usuario interviene, se suelta el control
  const cancelar = () => {
    cancelAnimationFrame(cuadro);
    eventos.forEach((e) => window.removeEventListener(e, cancelar));
  };

  const paso = (ahora) => {
    comienzo ??= ahora;
    const t = Math.min((ahora - comienzo) / duracion, 1);
    const suave = t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
    ir(inicio + (destino - inicio) * suave);
    if (t < 1) cuadro = requestAnimationFrame(paso);
    else cancelar();
  };

  eventos.forEach((e) => window.addEventListener(e, cancelar, { passive: true }));
  cuadro = requestAnimationFrame(paso);
}

const claveEnlace = (archivo) =>
  archivo.replace(/^temas\//i, "").replace(/\.json$/i, "");

const OPCIONES_BUSQUEDA = manifest.cursos.flatMap((curso) => [
  { type: "curso", nombre: curso.nombre },
  ...curso.temas.map((tema) => ({
    type: "tema",
    curso: curso.nombre,
    tema: tema.tema,
    archivo: tema.archivo
  }))
]);
function normalizarTexto(texto) {
  return String(texto || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}
// Nombre legible para la URL: sin tildes ni símbolos, con guiones.
const aSlug = (texto) =>
  normalizarTexto(texto)
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

// archivo del tema -> "curso/nombre-del-tema". Si dos temas del mismo curso
// se llaman igual, los siguientes llevan -2, -3...
const ENLACES_TEMA = new Map();
const enlacesUsados = new Set();
for (const item of OPCIONES_BUSQUEDA) {
  if (item.type !== "tema") continue;
  const base = `${aSlug(item.curso)}/${aSlug(item.tema)}`;
  let enlace = base;
  for (let n = 2; enlacesUsados.has(enlace); n++) enlace = `${base}-${n}`;
  enlacesUsados.add(enlace);
  ENLACES_TEMA.set(item.archivo, enlace);
}
// Busca en el manifest el tema recomendado (por curso y nombre, sin
// importar mayúsculas ni tildes) para poder abrirlo desde el inicio.
function buscarTemaRecomendado(curso, tema) {
  const limpiar = (t) => normalizarTexto(t).replace(/\s+/g, " ");
  const objetivo = limpiar(tema);
  return (
    OPCIONES_BUSQUEDA.find(
      (o) =>
        o.type === "tema" &&
        o.curso === curso &&
        limpiar(o.tema) === objetivo
    ) || null
  );
}
function adaptarEjerciciosAparte(data) {
  if (!data || !Array.isArray(data.ejercicios) || data.ejercicios.length === 0) {
    return data;
  }
  const ejercicios = data.ejercicios;
  const theory = (data.theory || []).filter(
    (seccion) => seccion?.titulo !== "Ejercicios"
  );
  const totalPuntosTeoria = theory.reduce(
    (total, seccion) => total + (seccion.puntos?.length || 0),
    0
  );
  const examenTeoria = Array.from(
    { length: totalPuntosTeoria },
    (_, i) => (data.examen || [])[i] ?? null
  );
  return {
    ...data,
    theory: [
      ...theory,
      {
        titulo: "Ejercicios",
        puntos: ejercicios.map((_, i) => ({
          texto: `Ejercicio ${i + 1}`,
          explicacion: ""
        }))
      }
    ],
    examen: [...examenTeoria, ...ejercicios]
  };
}
// Temas de inglés: su contenido está en data.secciones (teoria + ejemplos),
// no en data.theory. Solo para el buscador: un punto por sección.
function aplanarSeccionesIngles(data) {
  return (data?.secciones || []).map((sec, i) => ({
    id: `${i}-0`,
    seccionTitulo: sec.titulo,
    texto: String(sec.teoria || "").replace(/\*\*/g, ""),
    explicacion: (sec.ejemplos || [])
      .map((e) => `${e.en} — ${e.es}`)
      .join(" · ")
  }));
}
// Convierte data.theory en una lista plana de puntos con id estable
// "idxSeccion-idxPunto" y el título de su sección.
function aplanarTeoria(data) {
  return (data?.theory || []).flatMap((seccion, idxSeccion) =>
    seccion.puntos.map((p, idxPunto) => ({
      ...p,
      id: `${idxSeccion}-${idxPunto}`,
      seccionTitulo: seccion.titulo
    }))
  );
}
export default function MiEstudioPage() {
  const [topicData, setTopicData] = useState(null);
  const [progresoIngles, setProgresoIngles] = useState(cargarProgresoIngles);
  const [cursoSeleccionado, setCursoSeleccionado] = useState(null);
  const [, setLoading] = useState(false);
  const [dueloInicioAbierto, setDueloInicioAbierto] = useState(false);
  const [, setError] = useState("");
  const [flatPuntos, setFlatPuntos] = useState([]);
  const puntosBuscables = useMemo(
    () => flatPuntos.filter((p) => p.seccionTitulo !== "Ejercicios"),
    [flatPuntos]
  );
  const puntosTeoria = puntosBuscables;
  const temasDelCursoActual = useMemo(() => {
    const curso = manifest.cursos.find(
      (c) => c.nombre === topicData?.curso
    );
    return curso
      ? curso.temas.map((t) => ({
        curso: curso.nombre,
        tema: t.tema,
        archivo: t.archivo
      }))
      : null;
  }, [topicData?.curso]);
  const [teoriaVistaIndex, setTeoriaVistaIndex] = useState(0);
  const seccionesAgrupadas = useMemo(() => {
    const grupos = [];
    let tituloActual = null;
    let grupoActual = null;
    puntosTeoria.forEach(p => {
      if (p.seccionTitulo !== tituloActual) {
        tituloActual = p.seccionTitulo;
        grupoActual = { titulo: p.seccionTitulo, puntos: [] };
        grupos.push(grupoActual);
      }
      grupoActual.puntos.push(p);
    });
    return grupos;
  }, [puntosTeoria]);
  useEffect(() => {
    if (
      seccionesAgrupadas.length > 0 &&
      teoriaVistaIndex >= seccionesAgrupadas.length
    ) {
      setTeoriaVistaIndex(seccionesAgrupadas.length - 1);
    }
  }, [seccionesAgrupadas.length, teoriaVistaIndex]);
  // Al cambiar de título/sección (flechas, botones o teclas) sube al inicio
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [teoriaVistaIndex]);
  const seccionActual = seccionesAgrupadas[teoriaVistaIndex] || null;
  const puntosEstables = useMemo(() => {
    return aplanarTeoria(topicData);
  }, [topicData]);
  const [preguntasFinalesIds, setPreguntasFinalesIds] = useState([]);
  const [cardIndex, setCardIndex] = useState(0);
  const [ordenPreguntas, setOrdenPreguntas] = useState([]);
  const [posOrden, setPosOrden] = useState(0);
  const [maxUnlocked, setMaxUnlocked] = useState(0);
  const [stage, setStage] = useState("theory");
  const [isLevelMode, setIsLevelMode] = useState(false);
  const [textosSeleccionados, setTextosSeleccionados] = useState([]);
  const [textosCompletados, setTextosCompletados] = useState([]);
  const huboCambiosSinGuardarRef = useRef(false);
  const [mostrarCongratulations, setMostrarCongratulations] = useState(false);
  const [mostrarConfirmacionSalida, setMostrarConfirmacionSalida] = useState(false);
  const [temaProximoSalida, setTemaProximoSalida] = useState(null);
  const [destinoSalida, setDestinoSalida] = useState("tema");
  const [mostrarBarraTeoria, setMostrarBarraTeoria] = useState(false);
  // Función del botón "volver" de la cabecera del chat (null = no se muestra).
  const [volverChat, setVolverChat] = useState(null);
  const { setFooterHidden } = useFooterVisibility();
  useEffect(() => {
    const ocultar =
      Boolean(topicData) &&
      (stage === "theory" || stage === "question");
    setFooterHidden(ocultar);
    return () => setFooterHidden(false);
  }, [topicData, stage, setFooterHidden]);
  useEffect(() => {
    if (!topicData?.curso || !topicData?.tema) return;
    const idsTeoriaNormal = flatPuntos
      .filter((p) => p.seccionTitulo !== "Ejercicios")
      .map((p) => p.id);
    const total = idsTeoriaNormal.length;
    if (total === 0) return;
    const correctas = textosCompletados.filter(
      (id) => idsTeoriaNormal.includes(id)
    ).length;
    const progreso = correctas / total;
    localStorage.setItem(
      `avance_${topicData.curso}_${topicData.tema}`,
      String(Math.round(progreso * 100))
    );
    const estrellas =
      progreso >= 1
        ? 3
        : progreso >= 2 / 3
          ? 2
          : progreso >= 1 / 3
            ? 1
            : 0;
    const claveTema = `${topicData.curso}_${topicData.tema}`;
    let todasLasEstrellas = {};
    try {
      todasLasEstrellas = JSON.parse(
        localStorage.getItem("estrellasTemas") || "{}"
      );
    } catch {
      todasLasEstrellas = {};
    }
    const actual = todasLasEstrellas[claveTema];
    if (
      !actual ||
      actual.estrellas !== estrellas ||
      actual.correctas !== correctas ||
      actual.total !== total
    ) {
      todasLasEstrellas[claveTema] = {
        estrellas,
        correctas,
        total
      };
      localStorage.setItem(
        "estrellasTemas",
        JSON.stringify(todasLasEstrellas)
      );
    }
  }, [textosCompletados, flatPuntos, topicData]);
  useEffect(() => {
    const handleBeforeUnload = () => {
      if (
        stage !== "theory" ||
        (textosSeleccionados.length === 0 &&
          textosCompletados.length === 0)
      ) {
        return;
      }
      if (topicData?.archivo) {
        localStorage.setItem(
          `textos_${topicData.archivo}`,
          JSON.stringify({
            textos: textosSeleccionados,
            completados: textosCompletados
          })
        );
      }
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () =>
      window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [
    stage,
    textosSeleccionados,
    textosCompletados,
    topicData?.archivo
  ]);
  const [countdown, setCountdown] = useState(0);
  const [vidas, setVidas] = useState(5);
  const [mostrarModalRendirse, setMostrarModalRendirse] = useState(false);
  const [alertaVidas, setAlertaVidas] = useState(null);
  const [modoExamenTema, setModoExamenTema] = useState(false);
  const [faseExamenTema, setFaseExamenTema] = useState("preguntas");
  const [indiceExamenTema, setIndiceExamenTema] = useState(0);
  const [titulosFinalesExamen, setTitulosFinalesExamen] = useState([]);
  // Videojuego con estrellas (separado de "estrellasTemas" del panel de niveles)
  const [juegoTitulo, setJuegoTitulo] = useState(null);
  const [juegoAcertadas, setJuegoAcertadas] = useState([]);
  // true si el examen recién entregado dejó todo acertado (3 estrellas de tema)
  const examenTresEstrellasRef = useRef(false);
  const vidaPerderRef = useRef(null);
  const ceroVidasRef = useRef(null);
  const alertaNotificacionRef = useRef(null);
  useEffect(() => {
    if (!alertaVidas) return;
    const delay = alertaVidas === "cero" ? 2500 : 3200;
    const t = setTimeout(() => {
      setAlertaVidas(null);
      if (alertaVidas === "cero") setVidas(5);
    }, delay);
    return () => clearTimeout(t);
  }, [alertaVidas]);
  const [corazonRoto, setCorazonRoto] = useState(false);
  useEffect(() => {
    if (!alertaVidas) {
      setCorazonRoto(false);
      return;
    }
    const t = setTimeout(() => {
      setCorazonRoto(true);
    }, 700);
    return () => clearTimeout(t);
  }, [alertaVidas]);
  function renderCorazonesVidas() {
    return (
      <div className="vidas-fullscreen__hearts">
        {Array.from({ length: 5 }).map((_, i) => {
          if (i < vidas) {
            return (
              <i
                key={i}
                className="bi bi-heart-fill vidas-fullscreen__heart is-full"
              />
            );
          }
          if (i === vidas) {
            return (
              <i
                key={i}
                className={`vidas-fullscreen__heart ${corazonRoto
                    ? "bi bi-heartbreak is-roto"
                    : "bi bi-heart-fill is-a-punto"
                  }`}
              />
            );
          }
          return (
            <i
              key={i}
              className="bi bi-heartbreak vidas-fullscreen__heart is-roto"
            />
          );
        })}
      </div>
    );
  }
  const [examenPreguntas, setExamenPreguntas] = useState([]);
  const [nivelIndex, setNivelIndex] = useState(0);
  const [nivelMaxUnlocked, setNivelMaxUnlocked] = useState(0);
  const [, setNivelCompletions] = useState({});
  const [, setUltimoFlipIndex] = useState(0);
  const [isFlipQuiz, setIsFlipQuiz] = useState(false);
  const [quizBatch, setQuizBatch] = useState([]);
  const [quizPos, setQuizPos] = useState(0);
  const [preguntasVistas, setPreguntasVistas] = useState({});
  const [seenQuestionsOpen, setSeenQuestionsOpen] = useState(false);
  const [repasoQuizActivo, setRepasoQuizActivo] = useState(false);
  const [repasoQuizBatch, setRepasoQuizBatch] = useState([]);
  const [repasoQuizPos, setRepasoQuizPos] = useState(0);
  const [repasoDesdeTeoria, setRepasoDesdeTeoria] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [avisoContinuarVacio, setAvisoContinuarVacio] = useState(false);
  const avisoContinuarVacioTimeoutRef = useRef(null);
  function mostrarAvisoContinuarVacio() {
    clearTimeout(avisoContinuarVacioTimeoutRef.current);
    setAvisoContinuarVacio(true);
    avisoContinuarVacioTimeoutRef.current = setTimeout(
      () => setAvisoContinuarVacio(false),
      2500
    );
  }
  useEffect(() => {
    return () =>
      clearTimeout(avisoContinuarVacioTimeoutRef.current);
  }, []);
  const [temasOpen, setTemasOpen] = useState(false);
  const [score, setScore] = useState(0);
  const [wrongCount, setWrongCount] = useState(0);
  const [preguntasFalladas, setPreguntasFalladas] = useState({});
  const [questionResult, setQuestionResult] = useState(null);
  const [attemptKey, setAttemptKey] = useState(0);
  const [, setLevelCompletions] = useState({});
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [configOpen, setConfigOpen] = useState(false);
  const [confirmLeave, setConfirmLeave] = useState(false);
  const [nombreUsuario, setNombreUsuario] = useLocalStorage(
    "miEstudio_nombreUsuario",
    null
  );
  const [preguntaModoAbierta, setPreguntaModoAbierta] = useState(false);
  // Se activa cuando el tema se abre desde fuera (p. ej. "regresar"
  // desde Pomodoro): en ese caso no se pregunta si ver la teoría.
  const omitirModoEstudioRef = useRef(false);
  const [modoEstudio, setModoEstudio] = useState("completo");
  const [esModoAdicionales, setEsModoAdicionales] = useState(false);
  const [pomodoroAlarmaAbierta, setPomodoroAlarmaAbierta] = useState(false);
  const [pomodoroAlarmaLabel, setPomodoroAlarmaLabel] = useState("");
  const pomodoro = usePomodoro();
  // Se recuerda el último fin ya visto para no repetir el aviso al volver.
  const finVistoRef = useRef(pomodoro.finSesion);
  useEffect(() => {
    if (pomodoro.finSesion === finVistoRef.current) return;
    finVistoRef.current = pomodoro.finSesion;
    setPomodoroAlarmaLabel(pomodoro.finSesion?.label || "");
    setPomodoroAlarmaAbierta(true);
  }, [pomodoro.finSesion]);
  // Mientras este aviso está abierto, la pregunta "¿añadir otro pomodoro?"
  // espera; sale cuando lo cierras (u omites, o vas al Pomodoro).
  useEffect(() => {
    pomodoro.setAvisoFinAbierto(pomodoroAlarmaAbierta);
    return () => pomodoro.setAvisoFinAbierto(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pomodoroAlarmaAbierta]);
  function irAPomodoroDesdeAlarma() {
    setPomodoroAlarmaAbierta(false);
    if (topicData?.tema) guardarRetorno(topicData.tema);
    navigate("/pomodoro");
  }
  function irAPomodoroDesdeModoEstudio() {
    setPreguntaModoAbierta(false);
    pomodoro.reiniciar(25);
    if (topicData?.tema) guardarRetorno(topicData.tema);
    // Mismo enlace que usa el menú de la TopBar: Pomodoro entra directo al
    // curso del tema para poder iniciar.
    navigate(
      topicData?.curso
        ? `/pomodoro?curso=${encodeURIComponent(
            topicData.curso
          )}&tema=${encodeURIComponent(topicData.tema || "")}`
        : "/pomodoro"
    );
  }
  const [repasoGuardadoMsg, setRepasoGuardadoMsg] = useState(false);
  const [repasoGuardadoSaliendo, setRepasoGuardadoSaliendo] =
    useState(false);
  const repasoGuardadoTimers = useRef([]);
  const [sinPreguntaAlerta, setSinPreguntaAlerta] = useState(false);
  const [sinSeleccionAlerta, setSinSeleccionAlerta] = useState(false);
  const [faltaCompletarTeoria, setFaltaCompletarTeoria] =
    useState(false);
  const [sinPreguntaSaliendo, setSinPreguntaSaliendo] = useState(false);
  const sinPreguntaTimers = useRef([]);
  const [confirmGuardarRepasoFinal, setConfirmGuardarRepasoFinal] =
    useState(false);
  // Solo en memoria: al no persistir en storage, el toast vuelve a
  // mostrarse en cada recarga de la página (F5), en vez de una sola vez.
  const [pantallaToastVisto, setPantallaToastVisto] = useState(false);
  const [pantallaToastVisible, setPantallaToastVisible] = useState(false);
  const [pantallaToastSaliendo, setPantallaToastSaliendo] =
    useState(false);
  const pantallaToastTimers = useRef([]);
  function cerrarPantallaToast() {
    setPantallaToastSaliendo(true);
    setPantallaToastVisto(true);
    pantallaToastTimers.current.push(
      setTimeout(() => {
        setPantallaToastVisible(false);
        setPantallaToastSaliendo(false);
      }, 300)
    );
  }
  useEffect(() => {
    if (sinPreguntaAlerta && alertaNotificacionRef.current) {
      alertaNotificacionRef.current.currentTime = 0;
      alertaNotificacionRef.current.play().catch((err) => {
        console.error(
          "Error al reproducir sonido de alerta:",
          err
        );
      });
    }
  }, [sinPreguntaAlerta]);
  useEffect(() => {
    return () => {
      repasoGuardadoTimers.current.forEach(clearTimeout);
      sinPreguntaTimers.current.forEach(clearTimeout);
      pantallaToastTimers.current.forEach(clearTimeout);
    };
  }, []);
  useEffect(() => {
    if (true || pantallaToastVisto || isFullscreen) return;
    const t = setTimeout(
      () => setPantallaToastVisible(true),
      700
    );
    return () => clearTimeout(t);
  }, [pantallaToastVisto, isFullscreen]);
  useEffect(() => {
    function onFullscreenChange() {
      setIsFullscreen(!!document.fullscreenElement);
    }
    document.addEventListener(
      "fullscreenchange",
      onFullscreenChange
    );
    return () =>
      document.removeEventListener(
        "fullscreenchange",
        onFullscreenChange
      );
  }, []);
  useEffect(() => {
    let timer = null;
    if (stage === "question" && countdown > 0) {
      timer = setInterval(() => {
        setCountdown((prev) => prev - 1);
      }, 1000);
    }
    return () => {
      if (timer) clearInterval(timer);
    };
  }, [stage, countdown]);
  useEffect(() => {
    if (topicData) {
      localStorage.setItem(
        `ultimaCard_${topicData.curso}_${topicData.tema}`,
        cardIndex.toString()
      );
    }
  }, [cardIndex, topicData]);
  function toggleFullscreen() {
    if (!document.fullscreenElement) {
      document.documentElement
        .requestFullscreen()
        .catch((err) => {
          console.error(
            "Error al entrar en pantalla completa:",
            err
          );
        });
    } else if (document.exitFullscreen) {
      document.exitFullscreen();
    }
  }
  function guardarResultadoIngles(idNivel, idSeccion, r) {
    setProgresoIngles((prev) => {
      const nivel = prev[idNivel] || { secciones: {} };
      const antes = nivel.secciones[idSeccion] || {};
      const mejor = Math.max(
        antes.mejor || 0,
        r.aciertos / r.total
      );
      const nuevo = {
        ...prev,
        [idNivel]: {
          secciones: {
            ...nivel.secciones,
            [idSeccion]: {
              mejor,
              dominada: !!antes.dominada || r.dominada
            }
          }
        }
      };
      guardarProgresoIngles(nuevo);
      return nuevo;
    });
  }
  async function cargarPuntosTema(item) {
    const res = await fetch(import.meta.env.BASE_URL + item.archivo);
    if (!res.ok) {
      throw new Error("No se encontró el archivo del tema");
    }
    const data = adaptarEjerciciosAparte(await res.json());
    if (data?.secciones && !data?.theory) {
      return aplanarSeccionesIngles(data);
    }
    return aplanarTeoria(data).filter(
      (p) => p.seccionTitulo !== "Ejercicios"
    );
  }
  async function abrirTema(item) {
    const omitirModoEstudio = omitirModoEstudioRef.current;
    omitirModoEstudioRef.current = false;
    window.scrollTo(0, 0);
    // Quita el foco de cualquier botón/input para que las flechas funcionen sin hacer clic
    document.activeElement?.blur?.();
    setLoading(true);
    setError("");
    localStorage.setItem(
      "ultimoTemaAbierto",
      JSON.stringify({
        curso: item.curso,
        tema: item.tema,
        archivo: item.archivo
      })
    );
    try {
      const res = await fetch(
        import.meta.env.BASE_URL + item.archivo
      );
      if (!res.ok) {
        throw new Error("No se encontró el archivo del tema");
      }
      const data = adaptarEjerciciosAparte(await res.json());
      const puntos = aplanarTeoria(data);
      const examenList = data.examen || [];
      const storageCompletionsKey =
        `completions_${item.curso}_${item.tema}`;
      const storedCompletions = JSON.parse(
        localStorage.getItem(storageCompletionsKey) || "{}"
      );
      setLevelCompletions(storedCompletions);
      const storageMaxUnlKey =
        `maxUnlocked_${item.curso}_${item.tema}`;
      const storedMax = parseInt(
        localStorage.getItem(storageMaxUnlKey) || "0",
        10
      );
      setMaxUnlocked(storedMax);
      const storageNivelCompletionsKey =
        `examenCompletions_${item.curso}_${item.tema}`;
      const storedNivelCompletions = JSON.parse(
        localStorage.getItem(storageNivelCompletionsKey) || "{}"
      );
      setNivelCompletions(storedNivelCompletions);
      const storageNivelMaxKey =
        `examenMaxUnlocked_${item.curso}_${item.tema}`;
      const storedNivelMax = parseInt(
        localStorage.getItem(storageNivelMaxKey) || "0",
        10
      );
      setNivelMaxUnlocked(storedNivelMax);
      setExamenPreguntas(examenList);
      setNivelIndex(0);
      const storageUltimaCardKey =
        `ultimaCard_${item.curso}_${item.tema}`;
      let cardInicial = parseInt(
        localStorage.getItem(storageUltimaCardKey) || "0",
        10
      );
      if (cardInicial >= puntos.length) cardInicial = 0;
      const storagePreguntasVistasKey =
        `preguntasVistas_${item.curso}_${item.tema}`;
      const storedPreguntasVistas = JSON.parse(
        localStorage.getItem(storagePreguntasVistasKey) || "{}"
      );
      setPreguntasVistas(storedPreguntasVistas);
      setTextosSeleccionados([]);
      setTextosCompletados([]);
      setTeoriaVistaIndex(0);
      setEsModoAdicionales(false);
      huboCambiosSinGuardarRef.current = false;
      const storageTextosKey = `textos_${item.archivo}`;
      const textosGuardados =
        localStorage.getItem(storageTextosKey);
      if (textosGuardados) {
        try {
          const { textos, completados } =
            JSON.parse(textosGuardados);
          setTextosSeleccionados(textos || []);
          setTextosCompletados(completados || []);
        } catch { }
      }
      setTopicData({
        ...data,
        curso: item.curso,
        tema: item.tema,
        archivo: item.archivo
      });
      setFlatPuntos(puntos);
      setCardIndex(cardInicial);
      setUltimoFlipIndex(cardInicial);
      setIsFlipQuiz(false);
      setQuizBatch([]);
      setQuizPos(0);
      setOrdenPreguntas([]);
      setPosOrden(0);
      setStage("theory");
      setModoEstudio("completo");
      setIsLevelMode(false);
      setScore(0);
      setWrongCount(0);
      setPreguntasFalladas({});
      setQuestionResult(null);
      setAttemptKey(0);
      setSearchOpen(false);
      setCountdown(0);
      setVidas(5);
      setMostrarModalRendirse(false);
      setAlertaVidas(null);
      setSinPreguntaAlerta(false);
      // Inglés (niveles con secciones/leccion) no pregunta si mostrar la teoría.
      // Sin examen ni ejercicios tampoco hay nada que elegir: se muestra la teoría.
      const tienePreguntas =
        (data.examen?.length ?? 0) > 0 ||
        (data.ejercicios?.length ?? 0) > 0;
      setPreguntaModoAbierta(
        !omitirModoEstudio &&
        !(data.secciones || data.leccion) &&
        tienePreguntas
      );
    } catch (e) {
      console.error("Error en abrirTema:", e);
      setError(`No pude cargar "${item.tema}". (${e.message})`);
    } finally {
      setLoading(false);
    }
  }
  // Prompt de examen/ejercicios del curso (letras, matemática o ciencias),
  // con el JSON de teoría del tema como entrada.
  // tipo: "examen" | "ejercicio" | "ambos"
  function construirPromptChatGpt(tipo) {
    const base = construirPromptExamen({
      curso: topicData?.curso || "",
      tema: topicData?.tema || ""
    });
    let solicitud = "";
    if (tipo === "examen") {
      solicitud =
        "\nSOLICITUD: en el segundo mensaje entrega únicamente la clave «examen» (Bloque A).";
    } else if (tipo === "ejercicio") {
      solicitud =
        "\nSOLICITUD: en el segundo mensaje entrega únicamente la clave «ejercicios» (Bloque B).";
    }
    const teoriaJson = JSON.stringify({
      curso: topicData?.curso || "",
      tema: topicData?.tema || "",
      theory: topicData?.theory || []
    });
    return `${base}${solicitud}\n\nJSON DE TEORÍA (entrada):\n${teoriaJson}`;
  }
  async function abrirChatGptConPrompt(prompt) {
    try {
      await navigator.clipboard.writeText(prompt);
      window.open(
        "https://chatgpt.com/",
        "_blank",
        "noopener,noreferrer"
      );
    } catch (error) {
      console.error(
        "No se pudo copiar el prompt:",
        error
      );
      window.open(
        `https://chatgpt.com/?q=${encodeURIComponent(prompt)}`,
        "_blank",
        "noopener,noreferrer"
      );
    }
  }
  async function generarCuestionarioDECO() {
    if (!topicData) return;
    await abrirChatGptConPrompt(
      construirPromptChatGpt("examen")
    );
  }
  // Desde el chat de la teoría: "examen", "ejercicio" o ambos.
  function pedirExamenChatGpt(tipo) {
    if (!topicData) return;
    abrirChatGptConPrompt(
      construirPromptChatGpt(tipo)
    );
  }
  // Junta toda la teoría del tema (textos y explicaciones) en texto normal,
  // la copia junto con un pedido y abre ChatGPT para ordenarla en el cuaderno.
  function copiarTeoriaParaCuaderno() {
    if (!topicData) return;
    const bloques = seccionesAgrupadas
      .filter((sec) => sec.titulo !== "Ejercicios")
      .map((sec) => {
        const lineas = sec.puntos.map((p) =>
          [p.texto, p.explicacion].filter(Boolean).join("\n")
        );
        return `${sec.titulo}\n${lineas.join("\n\n")}`;
      });
    const prompt = `Ayúdame a ordenar la siguiente teoría para escribirla en mi cuaderno. Organízala por secciones, con títulos claros y las ideas principales en orden, sin inventar información ni quitar contenido importante.

CURSO: ${topicData.curso || ""}
TEMA: ${topicData.tema || ""}

TEORÍA:

${bloques.join("\n\n\n")}`;
    abrirChatGptConPrompt(prompt);
  }
  function pedirAbrirTema(item) {
    const hayCambiosSinGuardar =
      stage === "theory" &&
      topicData?.archivo &&
      topicData.archivo !== item.archivo &&
      huboCambiosSinGuardarRef.current;
    if (hayCambiosSinGuardar) {
      setTemaProximoSalida(item);
      setDestinoSalida("tema");
      setMostrarConfirmacionSalida(true);
      return;
    }
    abrirTema(item);
  }
  function irADestinoSalida() {
    if (destinoSalida === "inicio") {
      setTopicData(null);
      setFlatPuntos([]);
      setStage("theory");
    } else if (temaProximoSalida) {
      abrirTema(temaProximoSalida);
    }
    setTemaProximoSalida(null);
  }
  function handleGuardarYSalir() {
    if (topicData?.archivo) {
      localStorage.setItem(
        `textos_${topicData.archivo}`,
        JSON.stringify({
          textos: textosSeleccionados,
          completados: textosCompletados
        })
      );
    }
    huboCambiosSinGuardarRef.current = false;
    setMostrarConfirmacionSalida(false);
    irADestinoSalida();
  }
  function handleSalirSinGuardar() {
    huboCambiosSinGuardarRef.current = false;
    setMostrarConfirmacionSalida(false);
    irADestinoSalida();
  }
  function handleCancelarSalida() {
    contenidoPendienteRef.current = null;
    setMostrarConfirmacionSalida(false);
    setTemaProximoSalida(null);
  }
  function seleccionarItem(item) {
    if (item.type === "contenido") {
      const secIndex = seccionesAgrupadas.findIndex(
        (sec) =>
          sec.puntos.some(
            (p) => p.id === item.puntoId
          )
      );
      if (secIndex !== -1) {
        setTeoriaVistaIndex(secIndex);
      }
      setSearchOpen(false);
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          const contenedorPunto =
            document.getElementById(
              `punto-${item.puntoId}`
            );
          contenedorPunto?.scrollIntoView({
            behavior: "smooth",
            block: "center"
          });
          // Toda la caja cambia de fondo durante 1 segundo
          if (contenedorPunto) {
            contenedorPunto.classList.remove(
              "punto-encontrado"
            );
            void contenedorPunto.offsetWidth;
            contenedorPunto.classList.add(
              "punto-encontrado"
            );
            setTimeout(
              () =>
                contenedorPunto.classList.remove(
                  "punto-encontrado"
                ),
              1000
            );
          }
        });
      });
      return;
    }
    if (item.type === "curso") {
      setCursoSeleccionado(item.nombre);
      setTemasOpen(true);
      setSearchOpen(false);
    } else {
      setCursoSeleccionado(item.curso);
      setTemasOpen(false);
      pedirAbrirTema(item);
    }
  }
  // Puntos de teoría de un tema (sin abrirlo), para buscar dentro de él
  // desde el mapa de temas. Se guarda en caché por archivo.
  const cachePuntosTemaRef = useRef(new Map());
  async function cargarPuntosTema(item) {
    const cache = cachePuntosTemaRef.current;
    if (cache.has(item.archivo)) {
      return cache.get(item.archivo);
    }
    const res = await fetch(
      import.meta.env.BASE_URL + item.archivo
    );
    if (!res.ok) {
      throw new Error("No se encontró el archivo del tema");
    }
    const data = adaptarEjerciciosAparte(await res.json());
    const puntos =
      data?.secciones && !data?.theory
        ? aplanarSeccionesIngles(data)
        : aplanarTeoria(data).filter(
          (p) => p.seccionTitulo !== "Ejercicios"
        );
    cache.set(item.archivo, puntos);
    return puntos;
  }
  // Resultado elegido en el buscador del mapa: abre ese tema (si no es el
  // que ya está abierto) y salta al punto encontrado.
  const contenidoPendienteRef = useRef(null);
  function abrirTemaEnPunto(temaItem, sel) {
    setTemasOpen(false);
    if (
      topicData?.archivo === temaItem.archivo &&
      stage === "theory"
    ) {
      seleccionarItem({
        type: "contenido",
        ...sel
      });
      return;
    }
    contenidoPendienteRef.current = {
      archivo: temaItem.archivo,
      sel
    };
    pedirAbrirTema({
      curso: nombreCursoActivo,
      tema: temaItem.tema,
      archivo: temaItem.archivo
    });
  }
  useEffect(() => {
    const pendiente = contenidoPendienteRef.current;
    if (
      !pendiente ||
      topicData?.archivo !== pendiente.archivo ||
      stage !== "theory" ||
      seccionesAgrupadas.length === 0
    ) {
      return;
    }
    contenidoPendienteRef.current = null;
    // Se vino a ver una parte concreta: no preguntar "teoría u omitir".
    setPreguntaModoAbierta(false);
    seleccionarItem({
      type: "contenido",
      ...pendiente.sel
    });
  });
  const teoriaCompleta = useMemo(() => {
    const idsTeoriaNormal = flatPuntos
      .filter((p) => p.seccionTitulo !== "Ejercicios")
      .map((p) => p.id);
    return (
      idsTeoriaNormal.length === 0 ||
      idsTeoriaNormal.every((id) =>
        textosSeleccionados.includes(id)
      )
    );
  }, [flatPuntos, textosSeleccionados]);
  function intentarCompletarTema() {
    if (!teoriaCompleta) {
      sinPreguntaTimers.current.forEach(clearTimeout);
      setSinSeleccionAlerta(false);
      setFaltaCompletarTeoria(true);
      setSinPreguntaSaliendo(false);
      setSinPreguntaAlerta(true);
      sinPreguntaTimers.current = [
        setTimeout(
          () => setSinPreguntaSaliendo(true),
          4000
        ),
        setTimeout(() => {
          setSinPreguntaAlerta(false);
          setSinPreguntaSaliendo(false);
        }, 4300)
      ];
      return;
    }
    finalizarTema();
  }
  function elegirModoEstudio(modo, opts = {}) {
    setPreguntaModoAbierta(false);
    setEsModoAdicionales(!!opts.soloAdicionales);
    if (modo === "solo_preguntas") {
      const originalExamen = topicData?.examen || [];
      let preguntasFinales = [];
      let idsFinales = [];
      let titulosFinales = [];
      if (opts.soloAdicionales) {
        const itemsFinales = flatPuntos
          .map((p, i) => ({
            punto: p,
            pregunta: originalExamen[i]
          }))
          .filter(
            (x) =>
              x.pregunta &&
              x.punto?.seccionTitulo ===
              "Ejercicios"
          );
        preguntasFinales = itemsFinales.map(
          (x) => x.pregunta
        );
        idsFinales = itemsFinales.map(
          (x) => x.punto.id
        );
        titulosFinales = itemsFinales.map(
          (x) => x.punto.seccionTitulo
        );
      } else if (opts.seleccionEspecifica) {
        const itemsFinales = flatPuntos
          .map((p, i) => ({
            id: p.id,
            pregunta: originalExamen[i],
            titulo: p.seccionTitulo
          }))
          .filter(
            (p) =>
              p.pregunta &&
              opts.seleccionEspecifica.includes(p.id)
          );
        preguntasFinales = itemsFinales.map(
          (p) => p.pregunta
        );
        idsFinales = itemsFinales.map(
          (p) => p.id
        );
        titulosFinales = itemsFinales.map(
          (p) => p.titulo
        );
      } else if (opts.requiereSeleccion) {
        if (textosSeleccionados.length === 0) {
          sinPreguntaTimers.current.forEach(clearTimeout);
          setSinSeleccionAlerta(true);
          setFaltaCompletarTeoria(false);
          setSinPreguntaSaliendo(false);
          setSinPreguntaAlerta(true);
          sinPreguntaTimers.current = [
            setTimeout(
              () => setSinPreguntaSaliendo(true),
              4000
            ),
            setTimeout(() => {
              setSinPreguntaAlerta(false);
              setSinPreguntaSaliendo(false);
            }, 4300)
          ];
          return;
        }
        const itemsPuntos = flatPuntos.map(
          (p, i) => ({
            id: p.id,
            pregunta: originalExamen[i],
            titulo: p.seccionTitulo
          })
        );
        const itemsVinculadosTeoria =
          itemsPuntos.filter(
            (p) =>
              p.pregunta &&
              textosSeleccionados.includes(p.id)
          );
        const itemsFinales =
          itemsVinculadosTeoria.length > 0
            ? itemsVinculadosTeoria
            : itemsPuntos.filter(
              (p) =>
                p.pregunta &&
                p.titulo !== "Ejercicios"
            );
        preguntasFinales = itemsFinales.map(
          (p) => p.pregunta
        );
        idsFinales = itemsFinales.map(
          (p) => p.id
        );
        titulosFinales = itemsFinales.map(
          (p) => p.titulo
        );
      } else {
        const itemsFinales = flatPuntos
          .map((p, i) => ({
            id: p.id,
            pregunta: originalExamen[i],
            titulo: p.seccionTitulo
          }))
          .filter(
            (p) =>
              p.pregunta &&
              p.titulo !== "Ejercicios"
          );
        preguntasFinales = itemsFinales.map(
          (p) => p.pregunta
        );
        idsFinales = itemsFinales.map(
          (p) => p.id
        );
        titulosFinales = itemsFinales.map(
          (p) => p.titulo
        );
      }
      if (preguntasFinales.length === 0) {
        sinPreguntaTimers.current.forEach(clearTimeout);
        setSinSeleccionAlerta(false);
        setFaltaCompletarTeoria(false);
        setSinPreguntaSaliendo(false);
        setSinPreguntaAlerta(true);
        sinPreguntaTimers.current = [
          setTimeout(
            () => setSinPreguntaSaliendo(true),
            4000
          ),
          setTimeout(() => {
            setSinPreguntaAlerta(false);
            setSinPreguntaSaliendo(false);
          }, 4300)
        ];
        setModoEstudio("completo");
        setStage("theory");
        return;
      }
      setExamenPreguntas(preguntasFinales);
      setPreguntasFinalesIds(idsFinales);
      setTitulosFinalesExamen(titulosFinales);
      examenTresEstrellasRef.current = false;
      const esJuegoConEstrellas =
        !!opts.seleccionEspecifica ||
        !!opts.soloAdicionales;
      if (esJuegoConEstrellas && topicData) {
        const tituloJuego =
          titulosFinales[0] || "Sin título";
        const registroJuego = leerRegistroJuego(
          topicData.curso,
          topicData.tema
        );
        setJuegoTitulo(tituloJuego);
        setJuegoAcertadas(
          idsAcertadosDeTitulo(
            registroJuego,
            tituloJuego
          ).filter((id) =>
            idsFinales.includes(id)
          )
        );
      } else {
        setJuegoTitulo(null);
        setJuegoAcertadas([]);
      }
      setModoExamenTema(
        !opts.seleccionEspecifica &&
        !opts.soloAdicionales
      );
      if (
        !opts.seleccionEspecifica &&
        !opts.soloAdicionales
      ) {
        setFaseExamenTema("preguntas");
      }
      const orden = shuffle(
        Array.from(
          {
            length: preguntasFinales.length
          },
          (_, i) => i
        )
      );
      setOrdenPreguntas(orden);
      setPosOrden(0);
      setCardIndex(orden[0] ?? 0);
      setModoEstudio("solo_preguntas");
      setStage("question");
      setIsFlipQuiz(false);
      setCountdown(0);
      setQuestionResult(null);
      setAttemptKey(0);
      setMostrarModalRendirse(false);
    }
  }
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [simulacroModalOpen, setSimulacroModalOpen] =
    useState(false);
  useEffect(() => {
    // Enlace directo a un tema: ?tema=curso/nombre-del-tema
    // (también se aceptan los enlaces antiguos con la ruta del archivo)
    const enlace = searchParams.get("tema");
    if (enlace) {
      const temaEnlace = OPCIONES_BUSQUEDA.find(
        (item) =>
          item.type === "tema" &&
          (ENLACES_TEMA.get(item.archivo) === enlace ||
            claveEnlace(item.archivo) === enlace)
      );
      if (temaEnlace) {
        omitirModoEstudioRef.current = true;
        seleccionarItem(temaEnlace);
        return;
      }
    }

    let q = searchParams.get("q");
    if (!q && searchParams.get("inicio")) {
      // Se pidió ir a Inicio de verdad: no reabrir el tema guardado de Pomodoro.
      guardarRetorno("");
      return;
    }
    if (!q) {
      const temaPendiente =
        leerYLimpiarRetorno();
      if (temaPendiente) q = temaPendiente;
    }
    if (!q) return;
    const qNorm = normalizarTexto(q);
    const temaMatch = OPCIONES_BUSQUEDA.find(
      (item) =>
        item.type === "tema" &&
        normalizarTexto(item.tema) === qNorm
    );
    const cursoMatch = OPCIONES_BUSQUEDA.find(
      (item) =>
        item.type === "curso" &&
        normalizarTexto(item.nombre) === qNorm
    );
    if (temaMatch) {
      omitirModoEstudioRef.current = true;
      seleccionarItem(temaMatch);
    } else if (cursoMatch) {
      seleccionarItem(cursoMatch);
    }
    window.history.replaceState(
      null,
      "",
      window.location.pathname
    );
  }, []);
  // La barra de direcciones muestra el enlace del tema abierto, para copiarlo.
  // Va después del efecto que lee la URL, para no borrarla antes de leerla.
  const habiaTemaRef = useRef(false);
  useEffect(() => {
    const archivo = topicData?.archivo;
    if (!archivo && !habiaTemaRef.current) return;
    habiaTemaRef.current = Boolean(archivo);
    const consulta = archivo
      ? `?tema=${encodeURIComponent(
        ENLACES_TEMA.get(archivo) || claveEnlace(archivo)
      ).replace(/%2F/g, "/")}`
      : "";
    window.history.replaceState(
      window.history.state,
      "",
      window.location.pathname + consulta
    );
  }, [topicData?.archivo]);

  function avanzarCard() {
    if (stage === "theory") return;
    if (repasoQuizActivo) {
      if (
        repasoQuizPos <
        repasoQuizBatch.length - 1
      ) {
        setRepasoQuizPos(
          repasoQuizPos + 1
        );
        setQuestionResult(null);
        setAttemptKey((k) => k + 1);
      } else {
        salirDeRepaso();
      }
      return;
    }
    if (isLevelMode) {
      if (
        nivelIndex <
        examenPreguntas.length - 1
      ) {
        setNivelIndex(nivelIndex + 1);
        setQuestionResult(null);
        setAttemptKey(0);
      } else {
        finalizarTema();
      }
      return;
    }
    if (isFlipQuiz) {
      if (
        quizPos <
        quizBatch.length - 1
      ) {
        setQuizPos(quizPos + 1);
        setQuestionResult(null);
        setAttemptKey((k) => k + 1);
      } else {
        setIsFlipQuiz(false);
        setUltimoFlipIndex(cardIndex + 1);
        setQuestionResult(null);
        setAttemptKey((k) => k + 1);
        setCountdown(0);
        if (
          cardIndex <
          flatPuntos.length - 1
        ) {
          setCardIndex(cardIndex + 1);
          setStage("theory");
        } else {
          finalizarTema();
        }
      }
      return;
    }
    if (modoEstudio === "solo_preguntas") {
      if (
        posOrden <
        ordenPreguntas.length - 1
      ) {
        const siguientePos =
          posOrden + 1;
        setPosOrden(siguientePos);
        setCardIndex(
          ordenPreguntas[siguientePos]
        );
        setStage("question");
        setIsLevelMode(false);
        setQuestionResult(null);
        setAttemptKey(0);
        setCountdown(0);
      } else {
        finalizarTema();
      }
      return;
    }
    if (
      cardIndex <
      flatPuntos.length - 1
    ) {
      setCardIndex(cardIndex + 1);
      setStage("theory");
      setIsLevelMode(false);
      setQuestionResult(null);
      setAttemptKey(0);
      setCountdown(0);
    } else {
      finalizarTema();
    }
  }
  // Primera pregunta del recorrido actual (según el modo en que se estudia).
  const esPrimeraPregunta = repasoQuizActivo
    ? repasoQuizPos === 0
    : isLevelMode
      ? nivelIndex === 0
      : isFlipQuiz
        ? quizPos === 0
        : modoEstudio === "solo_preguntas"
          ? posOrden === 0
          : cardIndex === 0;
  function retrocederCard() {
    if (stage === "theory") return;
    if (repasoQuizActivo) {
      if (repasoQuizPos > 0) {
        setRepasoQuizPos(
          repasoQuizPos - 1
        );
        setQuestionResult(null);
        setAttemptKey((k) => k + 1);
      }
      return;
    }
    if (isLevelMode) {
      if (nivelIndex > 0) {
        setNivelIndex(nivelIndex - 1);
        setQuestionResult(null);
        setAttemptKey(0);
      }
      return;
    }
    if (isFlipQuiz) {
      if (quizPos > 0) {
        setQuizPos(quizPos - 1);
        setQuestionResult(null);
        setAttemptKey((k) => k + 1);
      }
      return;
    }
    if (modoEstudio === "solo_preguntas") {
      if (posOrden > 0) {
        const anteriorPos =
          posOrden - 1;
        setPosOrden(anteriorPos);
        setCardIndex(
          ordenPreguntas[anteriorPos]
        );
        setStage("question");
        setIsLevelMode(false);
        setQuestionResult(null);
        setAttemptKey(0);
        setCountdown(0);
      }
      return;
    }
    if (cardIndex > 0) {
      setCardIndex(cardIndex - 1);
      setStage("theory");
      setIsLevelMode(false);
      setQuestionResult(null);
      setAttemptKey(0);
      setCountdown(0);
    }
  }
  function reintentarPregunta() {
    setQuestionResult(null);
    setAttemptKey((k) => k + 1);
  }
  function finalizarTema() {
    if (esModoAdicionales) {
      const idsEjercicios = flatPuntos
        .filter(
          (p) =>
            p.seccionTitulo ===
            "Ejercicios"
        )
        .map((p) => p.id);
      huboCambiosSinGuardarRef.current =
        true;
      setTextosSeleccionados((prev) => [
        ...prev,
        ...idsEjercicios.filter(
          (id) => !prev.includes(id)
        )
      ]);
    }
    if (!teoriaCompleta) {
      setStage("theory");
      setIsLevelMode(false);
      return;
    }
    setStage("finished");
    setConfirmGuardarRepasoFinal(true);
    setMostrarCongratulations(true);
    if (topicData) {
      const completados = JSON.parse(
        localStorage.getItem(
          "temasCompletados"
        ) || "[]"
      );
      const id =
        `${topicData.curso}_${topicData.tema}`;
      if (!completados.includes(id)) {
        completados.push(id);
        localStorage.setItem(
          "temasCompletados",
          JSON.stringify(completados)
        );
      }
    }
  }
  function volverATeoriaDesdeExamenTema() {
    setModoExamenTema(false);
    if (examenTresEstrellasRef.current) {
      // Sale de los resultados con todo acertado: cierra el tema.
      examenTresEstrellasRef.current =
        false;
      setStage("finished");
      setConfirmGuardarRepasoFinal(true);
      setMostrarCongratulations(true);
      if (topicData) {
        const completados = JSON.parse(
          localStorage.getItem(
            "temasCompletados"
          ) || "[]"
        );
        const id =
          `${topicData.curso}_${topicData.tema}`;
        if (!completados.includes(id)) {
          completados.push(id);
          localStorage.setItem(
            "temasCompletados",
            JSON.stringify(completados)
          );
        }
      }
      return;
    }
    setStage("theory");
    setIsLevelMode(false);
  }
  function finalizarTemaDesdeExamen(
    resultadosPorIndice = {}
  ) {
    // OJO: aquí NO se cierra el modo examen. TemaExamenView pasa solo a la
    // fase "resultados" y se cierra con su botón de volver a la teoría.
    // Guarda las estrellas del examen en localStorage (mejor marca + último).
    if (topicData) {
      const correctasExamen =
        Object.values(
          resultadosPorIndice
        ).filter(
          (estado) =>
            estado === "correcta"
        ).length;
      guardarEstrellasExamen(
        topicData.curso,
        topicData.tema,
        correctasExamen,
        examenPreguntas.length
      );
    }
    // Sincronizar aciertos del modo Examen con el progreso de teoría (estrellas).
    const idsAcertados = Object.entries(
      resultadosPorIndice
    )
      .filter(
        ([, estado]) =>
          estado === "correcta"
      )
      .map(
        ([indice]) =>
          preguntasFinalesIds[
          Number(indice)
          ]
      )
      .filter(Boolean)
      .filter((id) => {
        const punto = flatPuntos.find(
          (p) => p.id === id
        );
        return (
          punto &&
          punto.seccionTitulo !==
          "Ejercicios"
        );
      });
    if (idsAcertados.length > 0) {
      huboCambiosSinGuardarRef.current =
        true;
      setTextosCompletados((prev) => {
        const nuevos =
          idsAcertados.filter(
            (id) => !prev.includes(id)
          );
        return nuevos.length > 0
          ? [...prev, ...nuevos]
          : prev;
      });
      setTextosSeleccionados((prev) => {
        const nuevos =
          idsAcertados.filter(
            (id) => !prev.includes(id)
          );
        return nuevos.length > 0
          ? [...prev, ...nuevos]
          : prev;
      });
    }
    // Solo se muestra "Guardar tema" si con estos aciertos ya tiene las 3 estrellas
    // (todas las preguntas de teoría correctas, sin contar Ejercicios).
    const idsTeoriaNormal = flatPuntos
      .filter(
        (p) =>
          p.seccionTitulo !==
          "Ejercicios"
      )
      .map((p) => p.id);
    const completadosFinal =
      new Set([
        ...textosCompletados,
        ...idsAcertados
      ]);
    const tresEstrellas =
      idsTeoriaNormal.length === 0 ||
      idsTeoriaNormal.every((id) =>
        completadosFinal.has(id)
      );
    // Se recuerda si quedó todo acertado; el cierre del tema ocurre al salir
    // de la pantalla de resultados (volverATeoriaDesdeExamenTema).
    examenTresEstrellasRef.current =
      tresEstrellas;
  }
  function confirmarGuardarRepasoFinal(
    guardar
  ) {
    if (guardar && topicData) {
      registrarCursoCompletado({
        subject: topicData.curso,
        tema: topicData.tema
      });
    }
    setConfirmGuardarRepasoFinal(false);
  }
  const [botonArmado, setBotonArmado] =
    useState(null);
  function manejarBotonConfig(
    key,
    accion
  ) {
    if (botonArmado === key) {
      accion();
      setBotonArmado(null);
    } else {
      setBotonArmado(key);
    }
  }
  function guardarParaRepaso() {
    if (!topicData) return;
    registrarCursoCompletado({
      subject: topicData.curso,
      tema: topicData.tema
    });
    repasoGuardadoTimers.current.forEach(
      clearTimeout
    );
    setRepasoGuardadoSaliendo(false);
    setRepasoGuardadoMsg(true);
    repasoGuardadoTimers.current = [
      setTimeout(
        () =>
          setRepasoGuardadoSaliendo(true),
        1800
      ),
      setTimeout(() => {
        setRepasoGuardadoMsg(false);
        setRepasoGuardadoSaliendo(false);
      }, 2100)
    ];
  }
  function gameOver() {
    if (!topicData) return;
    localStorage.removeItem(
      `completions_${topicData.curso}_${topicData.tema}`
    );
    localStorage.removeItem(
      `maxUnlocked_${topicData.curso}_${topicData.tema}`
    );
    localStorage.removeItem(
      `examenCompletions_${topicData.curso}_${topicData.tema}`
    );
    localStorage.removeItem(
      `examenMaxUnlocked_${topicData.curso}_${topicData.tema}`
    );
    localStorage.removeItem(
      `ultimaCard_${topicData.curso}_${topicData.tema}`
    );
    borrarEstrellasJuego(
      topicData.curso,
      topicData.tema
    );
    setJuegoAcertadas([]);
    setLevelCompletions({});
    setMaxUnlocked(0);
    setNivelCompletions({});
    setNivelMaxUnlocked(0);
    setCardIndex(0);
    setNivelIndex(0);
    setStage("theory");
    setIsLevelMode(false);
    setScore(0);
    setWrongCount(0);
    setPreguntasFalladas({});
    setQuestionResult(null);
    setAttemptKey(0);
    setCountdown(0);
  }
  function rendirsePregunta() {
    setQuestionResult({
      isCorrect: false,
      rendido: true,
      vidasEnEsteIntento: vidas
    });
    let vistaKeyRendido = null;
    let vistaPreguntaRendido = null;
    if (isFlipQuiz) {
      const item = quizBatch[quizPos];
      if (item) {
        vistaKeyRendido =
          `ex-${item.puntoIndex}`;
        vistaPreguntaRendido =
          item.pregunta;
      }
    } else if (isLevelMode) {
      vistaKeyRendido =
        `ex-${nivelIndex}`;
      vistaPreguntaRendido =
        examenPreguntas[nivelIndex] ||
        null;
    } else if (
      modoEstudio === "solo_preguntas"
    ) {
      vistaKeyRendido =
        `ex-${cardIndex}`;
      vistaPreguntaRendido =
        examenPreguntas[cardIndex] ||
        null;
    } else {
      vistaKeyRendido =
        `pt-${cardIndex}`;
      vistaPreguntaRendido =
        flatPuntos[cardIndex]?.pregunta ||
        null;
    }
    if (
      vistaKeyRendido &&
      vistaPreguntaRendido
    ) {
      setPreguntasFalladas((prev) => ({
        ...prev,
        [vistaKeyRendido]: {
          pregunta:
            vistaPreguntaRendido
        }
      }));
    }
    setWrongCount((w) => w + 1);
  }
  function manejarRespuesta(correcto) {
    setQuestionResult({
      isCorrect: correcto,
      vidasEnEsteIntento: vidas
    });
    let vistaKey = null;
    let vistaPregunta = null;
    if (isFlipQuiz) {
      const item = quizBatch[quizPos];
      if (item) {
        vistaKey =
          `ex-${item.puntoIndex}`;
        vistaPregunta =
          item.pregunta;
      }
    } else if (isLevelMode) {
      vistaKey =
        `ex-${nivelIndex}`;
      vistaPregunta =
        examenPreguntas[nivelIndex] ||
        null;
    } else if (
      modoEstudio === "solo_preguntas"
    ) {
      vistaKey =
        `ex-${cardIndex}`;
      vistaPregunta =
        examenPreguntas[cardIndex] ||
        null;
    } else {
      vistaKey =
        `pt-${cardIndex}`;
      vistaPregunta =
        flatPuntos[cardIndex]?.pregunta ||
        null;
    }
    if (
      vistaKey &&
      vistaPregunta &&
      topicData
    ) {
      setPreguntasVistas((prev) => {
        if (prev[vistaKey]) return prev;
        const next = {
          ...prev,
          [vistaKey]: {
            pregunta: vistaPregunta
          }
        };
        localStorage.setItem(
          `preguntasVistas_${topicData.curso}_${topicData.tema}`,
          JSON.stringify(next)
        );
        return next;
      });
    }
    if (correcto) {
      setScore((s) => s + 1);
      if (
        juegoTitulo &&
        topicData &&
        modoEstudio ===
        "solo_preguntas" &&
        !isFlipQuiz &&
        !isLevelMode &&
        !repasoQuizActivo
      ) {
        const idJuego =
          preguntasFinalesIds[cardIndex];
        if (idJuego) {
          registrarAciertoJuego(
            topicData.curso,
            topicData.tema,
            juegoTitulo,
            idJuego,
            preguntasFinalesIds.length
          );
          setJuegoAcertadas(
            (prev) =>
              prev.includes(idJuego)
                ? prev
                : [...prev, idJuego]
          );
        }
      }
      let puntoIdRespondido = null;
      if (
        modoEstudio ===
        "solo_preguntas" &&
        preguntasFinalesIds[cardIndex]
      ) {
        puntoIdRespondido =
          preguntasFinalesIds[cardIndex];
      } else if (isFlipQuiz) {
        const item =
          quizBatch[quizPos];
        puntoIdRespondido = item
          ? flatPuntos[
            item.puntoIndex
          ]?.id || null
          : null;
      } else if (!isLevelMode) {
        puntoIdRespondido =
          flatPuntos[cardIndex]?.id ||
          null;
      }
      const puntoRespondido =
        puntoIdRespondido
          ? flatPuntos.find(
            (p) =>
              p.id ===
              puntoIdRespondido
          )
          : null;
      if (
        puntoIdRespondido &&
        puntoRespondido?.seccionTitulo !==
        "Ejercicios"
      ) {
        huboCambiosSinGuardarRef.current =
          true;
        setTextosCompletados(
          (prev) =>
            prev.includes(
              puntoIdRespondido
            )
              ? prev
              : [
                ...prev,
                puntoIdRespondido
              ]
        );
        setTextosSeleccionados(
          (prev) => {
            if (
              prev.includes(
                puntoIdRespondido
              )
            ) {
              return prev;
            }
            const newSelection = [
              ...prev,
              puntoIdRespondido
            ];
            const idsTeoriaNormal =
              flatPuntos
                .filter(
                  (p) =>
                    p.seccionTitulo !==
                    "Ejercicios"
                )
                .map((p) => p.id);
            if (
              idsTeoriaNormal.length >
              0 &&
              idsTeoriaNormal.every(
                (id) =>
                  newSelection.includes(
                    id
                  )
              )
            ) {
              setMostrarCongratulations(
                true
              );
            }
            return newSelection;
          }
        );
      }
      if (isLevelMode) {
        setNivelCompletions(
          (prev) => {
            const newCompletions = {
              ...prev,
              [nivelIndex]:
                (prev[nivelIndex] || 0) +
                1
            };
            if (topicData) {
              localStorage.setItem(
                `examenCompletions_${topicData.curso}_${topicData.tema}`,
                JSON.stringify(
                  newCompletions
                )
              );
            }
            return newCompletions;
          }
        );
        setNivelMaxUnlocked((m) => {
          const nextMax =
            nivelIndex === m
              ? m + 1
              : m;
          if (topicData) {
            localStorage.setItem(
              `examenMaxUnlocked_${topicData.curso}_${topicData.tema}`,
              nextMax
            );
          }
          return nextMax;
        });
      } else {
        setLevelCompletions(
          (prev) => {
            const newCompletions = {
              ...prev,
              [cardIndex]:
                (prev[cardIndex] || 0) +
                1
            };
            if (topicData) {
              localStorage.setItem(
                `completions_${topicData.curso}_${topicData.tema}`,
                JSON.stringify(
                  newCompletions
                )
              );
            }
            return newCompletions;
          }
        );
        setMaxUnlocked((m) => {
          const nextMax =
            cardIndex === m
              ? m + 1
              : m;
          if (topicData) {
            localStorage.setItem(
              `maxUnlocked_${topicData.curso}_${topicData.tema}`,
              nextMax
            );
          }
          return nextMax;
        });
      }
    } else {
      setWrongCount((w) => w + 1);
      if (vistaKey && vistaPregunta) {
        setPreguntasFalladas((prev) => ({
          ...prev,
          [vistaKey]: {
            pregunta: vistaPregunta
          }
        }));
      }
      setVidas((prevVidas) => {
        const nuevasVidas =
          prevVidas - 1;
        if (nuevasVidas === 3) {
          setAlertaVidas("tres");
        } else if (nuevasVidas === 1) {
          setAlertaVidas("una");
        } else if (nuevasVidas <= 0) {
          setAlertaVidas("cero");
          if (ceroVidasRef.current) {
            ceroVidasRef.current.currentTime = 0;
            ceroVidasRef.current
              .play()
              .catch(() => { });
          }
          gameOver();
        }
        if (
          nuevasVidas > 0 &&
          vidaPerderRef.current
        ) {
          vidaPerderRef.current.currentTime = 0;
          vidaPerderRef.current
            .play()
            .catch(() => { });
        }
        return nuevasVidas;
      });
    }
  }
  function reiniciarTarjetas() {
    setCardIndex(0);
    setUltimoFlipIndex(0);
    setIsFlipQuiz(false);
    setQuizBatch([]);
    setQuizPos(0);
    setStage("theory");
    setQuestionResult(null);
    setAttemptKey(0);
    setCountdown(0);
    setConfigOpen(false);
    setConfirmLeave(false);
    setConfirmGuardarRepasoFinal(false);
    setBotonArmado(null);
    setMostrarModalRendirse(false);
  }
  function verPreguntasVistas() {
    const lote = Object.entries(
      preguntasVistas
    )
      .map(([key, val]) => {
        if (
          val &&
          typeof val === "object" &&
          val.pregunta
        ) {
          return {
            key,
            pregunta: val.pregunta
          };
        }
        const i = Number(key);
        const pregunta =
          flatPuntos[i]?.pregunta;
        return pregunta
          ? { key, pregunta }
          : null;
      })
      .filter(Boolean);
    if (lote.length === 0) {
      sinPreguntaTimers.current.forEach(
        clearTimeout
      );
      setSinPreguntaSaliendo(false);
      setSinPreguntaAlerta(true);
      sinPreguntaTimers.current = [
        setTimeout(
          () =>
            setSinPreguntaSaliendo(true),
          1950
        ),
        setTimeout(() => {
          setSinPreguntaAlerta(false);
          setSinPreguntaSaliendo(false);
        }, 2250)
      ];
      return;
    }
    setRepasoQuizBatch(shuffle(lote));
    setRepasoQuizPos(0);
    setRepasoQuizActivo(true);
    setQuestionResult(null);
    setAttemptKey((k) => k + 1);
    if (stage !== "question") {
      setRepasoDesdeTeoria(true);
      setStage("question");
    } else {
      setRepasoDesdeTeoria(false);
    }
  }
  function salirDeRepaso() {
    setRepasoQuizActivo(false);
    setQuestionResult(null);
    setAttemptKey((k) => k + 1);
    if (repasoDesdeTeoria) {
      setStage("theory");
      setRepasoDesdeTeoria(false);
    }
  }
  const [confirmSalirApp, setConfirmSalirApp] =
    useState(false);
  const [
    confirmAbandonarPregunta,
    setConfirmAbandonarPregunta
  ] = useState(false);
  const temaExamenViewRef =
    useRef(null);
  function pedirAbandonarPregunta() {
    setConfirmAbandonarPregunta(true);
  }
  function cancelarAbandonarPregunta() {
    setConfirmAbandonarPregunta(false);
  }
  function confirmarAbandonarPregunta() {
    setConfirmAbandonarPregunta(false);
    if (
      modoExamenTema &&
      stage === "question" &&
      temaExamenViewRef.current
    ) {
      temaExamenViewRef.current.finalizarAhora();
      return;
    }
    abandonarJuego();
  }
  function cancelarSalirApp() {
    setConfirmSalirApp(false);
  }
  function confirmarSalirApp() {
    if (
      typeof window !== "undefined" &&
      window.Capacitor?.isNativePlatform?.()
    ) {
      const AppPlugin =
        window.Capacitor.Plugins?.App;
      if (AppPlugin?.exitApp) {
        AppPlugin.exitApp();
        return;
      }
    }
    window.close();
    setTimeout(() => {
      window.location.href =
        "about:blank";
    }, 300);
  }
  function irAInicio() {
    const hayCambiosSinGuardar =
      stage === "theory" &&
      topicData?.archivo &&
      huboCambiosSinGuardarRef.current;
    if (hayCambiosSinGuardar) {
      setTemaProximoSalida(null);
      setDestinoSalida("inicio");
      setMostrarConfirmacionSalida(true);
      return;
    }
    setTopicData(null);
    setFlatPuntos([]);
    setStage("theory");
  }
  function abandonarJuego() {
    setStage("theory");
    setIsLevelMode(false);
    setQuestionResult(null);
    setAttemptKey(0);
    setConfigOpen(false);
    setConfirmLeave(false);
    setConfirmGuardarRepasoFinal(false);
    setBotonArmado(null);
    setCountdown(0);
    setMostrarModalRendirse(false);
  }
  // Botón "atrás" del celular
  useBotonAtras(() => {
    if (!topicData) return false;
    if (stage === "question") setConfirmAbandonarPregunta((v) => !v);
    else irAInicio();
    return true;
  });
  const current = isLevelMode
    ? examenPreguntas[nivelIndex]
    : flatPuntos[cardIndex];
  const {
    musicaOn: musicaTeoriaOn,
    alternarMusica
  } = useMusicaFondo();
  const [preguntaChatGpt, setPreguntaChatGpt] =
    useState("");
  function enviarPreguntaChatGpt() {
    const pregunta =
      preguntaChatGpt.trim();
    if (!pregunta) return;
    const url =
      `https://chatgpt.com/?q=${encodeURIComponent(
        pregunta
      )}`;
    window.open(
      url,
      "_blank",
      "noopener,noreferrer"
    );
    setPreguntaChatGpt("");
  }
  const preguntaActual = repasoQuizActivo
    ? repasoQuizBatch[repasoQuizPos]
      ?.pregunta || null
    : isLevelMode
      ? current
      : isFlipQuiz
        ? quizBatch[quizPos]
          ?.pregunta || null
        : modoEstudio ===
          "solo_preguntas"
          ? examenPreguntas[
          cardIndex
          ] || null
          : null;
  const [
    modoPruebaAvance,
    setModoPruebaAvance
  ] = useState(false);
  useEffect(() => {
    function alternar() {
      setModoPruebaAvance(
        (actual) => {
          const nuevo = !actual;
          alert(
            nuevo
              ? "Modo prueba activado: ya puedes avanzar sin responder."
              : "Modo prueba desactivado."
          );
          return nuevo;
        }
      );
    }
    window.addEventListener(
      "mp-toggle",
      alternar
    );
    return () =>
      window.removeEventListener(
        "mp-toggle",
        alternar
      );
  }, []);
  const canAdvance =
    modoPruebaAvance ||
    stage !== "question" ||
    Boolean(
      questionResult &&
      questionResult.isCorrect
    );
  const [
    hintBloqueoVisible,
    setHintBloqueoVisible
  ] = useState(false);
  const hintBloqueoTimeoutRef =
    useRef(null);
  function mostrarHintBloqueo() {
    clearTimeout(
      hintBloqueoTimeoutRef.current
    );
    setHintBloqueoVisible(true);
    hintBloqueoTimeoutRef.current =
      setTimeout(
        () =>
          setHintBloqueoVisible(false),
        2000
      );
  }
  useAtajoBuscador(() => {
    if (!temasOpen && !configOpen) setSearchOpen(true);
  });
  useEffect(() => {
    function onKeyDown(e) {
      const tecla =
        e.key.toLowerCase();
      const el =
        document.activeElement;
      const tagActivo =
        el && el.tagName;
      const esCheckbox =
        el && el.type === "checkbox";
      // Escribiendo en un input/textarea: no tocar nada.
      // Con checkbox o botón enfocado las flechas siguen funcionando.
      if (
        (tagActivo === "INPUT" &&
          !esCheckbox) ||
        tagActivo === "TEXTAREA"
      ) {
        return;
      }
      if (
        tagActivo === "BUTTON" &&
        !tecla.startsWith("arrow")
      ) {
        return;
      }
      if (
        searchOpen ||
        configOpen ||
        temasOpen ||
        !topicData
      ) {
        return;
      }
      // =========================
      // NAVEGACIÓN DE TEORÍA
      // =========================
      if (
        stage === "theory" &&
        !isLevelMode
      ) {
        if (
          [
            "arrowleft",
            "arrowup",
            "a",
            "w"
          ].includes(tecla)
        ) {
          e.preventDefault();
          setTeoriaVistaIndex(
            (i) =>
              Math.max(0, i - 1)
          );
          return;
        }
        if (
          [
            "arrowright",
            "arrowdown",
            "d",
            "s"
          ].includes(tecla)
        ) {
          e.preventDefault();
          setTeoriaVistaIndex(
            (i) =>
              Math.min(
                seccionesAgrupadas.length -
                1,
                i + 1
              )
          );
          return;
        }
        // Enter → entrar al videojuego/examen
        if (tecla === "enter") {
          e.preventDefault();
          if (
            examenPreguntas.length > 0
          ) {
            elegirModoEstudio(
              "solo_preguntas",
              {
                requiereSeleccion: true
              }
            );
          } else {
            finalizarTema();
          }
          return;
        }
      }
      // =========================
      // VIDEOJUEGO / PREGUNTAS
      // =========================
      if (stage === "question") {
        if (countdown > 0) return;
        // Enter → avanzar o reintentar
        if (tecla === "enter") {
          e.preventDefault();
          if (
            questionResult &&
            questionResult.isCorrect
          ) {
            avanzarCard();
          } else if (
            questionResult &&
            !questionResult.isCorrect
          ) {
            reintentarPregunta();
          }
          return;
        }
        // Espacio → avanzar si está permitido
        if (tecla === " ") {
          e.preventDefault();
          if (canAdvance) {
            avanzarCard();
          }
          return;
        }
        // Flecha izquierda → anterior
        if (tecla === "arrowleft") {
          e.preventDefault();
          retrocederCard();
          return;
        }
        // Flecha derecha → siguiente
        if (tecla === "arrowright") {
          e.preventDefault();
          if (canAdvance) {
            avanzarCard();
          }
          return;
        }
      }
    }
    window.addEventListener(
      "keydown",
      onKeyDown
    );
    return () => {
      window.removeEventListener(
        "keydown",
        onKeyDown
      );
    };
  }, [
    stage,
    questionResult,
    searchOpen,
    configOpen,
    temasOpen,
    topicData,
    canAdvance,
    isLevelMode,
    countdown,
    examenPreguntas,
    elegirModoEstudio,
    finalizarTema,
    avanzarCard,
    retrocederCard,
    reintentarPregunta,
    seccionesAgrupadas.length
  ]);
  useEffect(() => {
    function onKeyDown(e) {
      const tecla =
        e.key.toLowerCase();
      const el =
        document.activeElement;
      const tagActivo =
        el && el.tagName;
      const esCheckbox =
        el && el.type === "checkbox";
      // Escribiendo en un input/textarea: no tocar nada.
      // Con checkbox o botón enfocado las flechas siguen funcionando.
      if (
        (tagActivo === "INPUT" &&
          !esCheckbox) ||
        tagActivo === "TEXTAREA"
      ) {
        return;
      }
      if (
        tagActivo === "BUTTON" &&
        !tecla.startsWith("arrow")
      ) {
        return;
      }
      if (
        searchOpen ||
        configOpen ||
        temasOpen ||
        !topicData
      ) {
        return;
      }
      // =========================
      // NAVEGACIÓN DE TEORÍA
      // =========================
      if (
        stage === "theory" &&
        !isLevelMode
      ) {
        if (
          [
            "arrowleft",
            "arrowup",
            "a",
            "w"
          ].includes(tecla)
        ) {
          e.preventDefault();
          setTeoriaVistaIndex(
            (i) =>
              Math.max(0, i - 1)
          );
          return;
        }
        if (
          [
            "arrowright",
            "arrowdown",
            "d",
            "s"
          ].includes(tecla)
        ) {
          e.preventDefault();
          setTeoriaVistaIndex(
            (i) =>
              Math.min(
                seccionesAgrupadas.length -
                1,
                i + 1
              )
          );
          return;
        }
        // Z → videojuego de la sección actual
        if (tecla === "z") {
          e.preventDefault();
          if (
            seccionActual?.puntos?.length >
            0
          ) {
            elegirModoEstudio(
              "solo_preguntas",
              {
                seleccionEspecifica:
                  seccionActual.puntos.map(
                    (p) => p.id
                  )
              }
            );
          }
          return;
        }
        // V → examen
        if (tecla === "v") {
          e.preventDefault();
          if (
            examenPreguntas.length > 0
          ) {
            elegirModoEstudio(
              "solo_preguntas"
            );
          }
          return;
        }
        // E → ejercicios (la M ahora es la música global)
        if (tecla === "e") {
          e.preventDefault();
          const idsEjercicios =
            flatPuntos
              .filter(
                (p) =>
                  p.seccionTitulo ===
                  "Ejercicios"
              )
              .map((p) => p.id);
          if (
            idsEjercicios.length > 0
          ) {
            elegirModoEstudio(
              "solo_preguntas",
              {
                soloAdicionales: true
              }
            );
          }
          return;
        }
        // Enter → completar tema
        if (tecla === "enter") {
          e.preventDefault();
          intentarCompletarTema();
          return;
        }
      }
      // =========================
      // VIDEOJUEGO / PREGUNTAS
      // =========================
      if (stage === "question") {
        if (countdown > 0) return;
        // Enter → avanzar o reintentar
        if (tecla === "enter") {
          e.preventDefault();
          if (
            questionResult &&
            questionResult.isCorrect
          ) {
            avanzarCard();
          } else if (
            questionResult &&
            !questionResult.isCorrect
          ) {
            reintentarPregunta();
          }
          return;
        }
        // Espacio → avanzar si está permitido
        if (tecla === " ") {
          e.preventDefault();
          if (canAdvance) {
            avanzarCard();
          }
          return;
        }
        // Flecha izquierda → anterior
        if (tecla === "arrowleft") {
          e.preventDefault();
          retrocederCard();
          return;
        }
        // Flecha derecha → siguiente
        if (tecla === "arrowright") {
          e.preventDefault();
          if (canAdvance) {
            avanzarCard();
          }
          return;
        }
      }
    }
    window.addEventListener(
      "keydown",
      onKeyDown
    );
    return () => {
      window.removeEventListener(
        "keydown",
        onKeyDown
      );
    };
  }, [
    stage,
    questionResult,
    searchOpen,
    configOpen,
    temasOpen,
    topicData,
    canAdvance,
    isLevelMode,
    countdown,
    examenPreguntas,
    elegirModoEstudio,
    finalizarTema,
    avanzarCard,
    retrocederCard,
    reintentarPregunta,
    seccionesAgrupadas.length,
    seccionActual,
    flatPuntos
  ]);
  const recomendacionesHoyInicio = useMemo(
    () => obtenerRecomendacionesHoy(),
    []
  );
  let ultimoTemaInicio = null;
  try {
    ultimoTemaInicio = JSON.parse(
      localStorage.getItem(
        "ultimoTemaAbierto"
      )
    );
  } catch {
    ultimoTemaInicio = null;
  }
  const avanceUltimoTema = ultimoTemaInicio
    ? Number(
        localStorage.getItem(
          `avance_${ultimoTemaInicio.curso}_${ultimoTemaInicio.tema}`
        )
      ) || 0
    : 0;

  const hora = new Date().getHours();
  const saludo =
    hora >= 5 && hora < 12 ? "Buenos días" : hora >= 12 && hora < 19 ? "Buenas tardes" : "Buenas noches";
  const momento = hora >= 5 && hora < 12 ? "manana" : hora >= 12 && hora < 19 ? "tarde" : "noche";
  let nombreInicio = "";
  try {
    const n = JSON.parse(localStorage.getItem("miEstudio_nombreUsuario"));
    if (typeof n === "string") nombreInicio = n.trim();
  } catch {
    /* Sin datos guardados: se muestra el saludo sin nombre. */
  }

  const wrapClass = [
    "mi-estudio__wrap",
    stage === "question"
      ? "is-question"
      : topicData
        ? "has-topbar"
        : "is-home"
  ].join(" ");
  const progresoPregunta =
    repasoQuizActivo
      ? {
        current:
          repasoQuizPos + 1,
        total:
          repasoQuizBatch.length
      }
      : isLevelMode
        ? {
          current:
            nivelIndex + 1,
          total:
            examenPreguntas.length
        }
        : isFlipQuiz
          ? {
            current:
              quizPos + 1,
            total:
              quizBatch.length
          }
          : modoEstudio ===
            "solo_preguntas"
            ? {
              current:
                posOrden + 1,
              total:
                ordenPreguntas.length
            }
            : {
              current:
                cardIndex + 1,
              total:
                flatPuntos.length
            };
  // Cronómetro del header: se reinicia con cada pregunta y se congela
  // cuando ya respondiste (o mientras corre la cuenta 3-2-1 del juego).
  const claveCronometro = modoExamenTema
    ? `examen-${indiceExamenTema}`
    : `${repasoQuizActivo
      ? "repaso-" + repasoQuizPos
      : isLevelMode
        ? "nivel-" + nivelIndex
        : isFlipQuiz
          ? "flip-" + cardIndex + "-" + quizPos
          : "teoria-" + cardIndex
    }-${attemptKey}`;
  const cronometroPausado =
    !modoExamenTema &&
    (countdown > 0 || questionResult !== null);
  const juegoConEstrellas =
    Boolean(juegoTitulo) &&
    modoEstudio ===
    "solo_preguntas" &&
    !modoExamenTema &&
    !repasoQuizActivo &&
    !isFlipQuiz &&
    !isLevelMode &&
    preguntasFinalesIds.length >
    0;
  // undefined = el HUD no muestra estrellas (repaso, etc.)
  const estrellasJuegoActuales =
    juegoConEstrellas
      ? calcularEstrellas(
        juegoAcertadas.length,
        preguntasFinalesIds.length
      )
      : undefined;
  const nombreCursoActivo =
    cursoSeleccionado ||
    (topicData
      ? topicData.curso
      : null);
  const cursoEncontrado =
    manifest.cursos.find(
      (c) =>
        c.nombre ===
        nombreCursoActivo
    );
  const temasDelCurso =
    cursoEncontrado
      ? cursoEncontrado.temas
      : [];
  return (
    <div className="mi-estudio">
      {!(stage === "theory" && flatPuntos.length > 0) && (
        <BuscadorTemaFlotante
          cargarPuntos={cargarPuntosTema}
          onAbrirTema={pedirAbrirTema}
        />
      )}
      <ModoEstudioModal
        open={preguntaModoAbierta}
        onElegir={elegirModoEstudio}
        onCerrar={() => elegirModoEstudio("teoria")}
        onIrAPomodoro={irAPomodoroDesdeModoEstudio}
      />
      <PomodoroAlarmModal
        open={pomodoroAlarmaAbierta}
        label={pomodoroAlarmaLabel}
        onIrAPomodoro={
          irAPomodoroDesdeAlarma
        }
        onClose={() => {
          setPomodoroAlarmaAbierta(
            false
          );
        }}
      />
      {topicData && (
        <TopBar
          stage={
            modoExamenTema
              ? faseExamenTema ===
                "resultados"
                ? "results"
                : "exam"
              : stage
          }
          esIngles={!!(topicData.secciones || topicData.leccion)}
          tema={topicData.tema}
          curso={topicData.curso}
          claveCronometro={claveCronometro}
          cronometroPausado={cronometroPausado}
          onAbrirBuscador={() =>
            setSearchOpen(true)
          }
          onTogglePomodoroMini={() =>
            setPomodoroMiniOpen(
              (o) => !o
            )
          }
          onAbrirTemas={() =>
            setTemasOpen(true)
          }
          temasOpen={temasOpen}
          musicaOn={musicaTeoriaOn}
          onToggleMusica={
            alternarMusica
          }
          onGuardarRepaso={
            guardarParaRepaso
          }
          isFullscreen={isFullscreen}
          onToggleFullscreen={
            toggleFullscreen
          }
          onAbandonarPregunta={
            pedirAbandonarPregunta
          }
          onIrInicio={irAInicio}
          onVolverTeoria={
            modoExamenTema &&
              faseExamenTema ===
              "resultados"
              ? volverATeoriaDesdeExamenTema
              : undefined
          }
          pdfVerUrl={
            topicData?.archivo
              ? `${window.location.origin}${import.meta.env.BASE_URL}${topicData.archivo.replace(/^temas\//i, "PDFs/").replace(/\.json$/i, ".pdf")}`
              : null
          }
          pdfDescargaUrl={
            topicData?.archivo
              ? `${import.meta.env.BASE_URL}${topicData.archivo.replace(/^temas\//i, "PDFs/").replace(/\.json$/i, ".pdf")}`
              : null
          }
        />
      )}
      {false &&
        pantallaToastVisible && (
          <div
            className={`repaso-toast is-top mi-estudio__pantalla-toast${pantallaToastSaliendo
                ? " is-saliendo"
                : ""
              }`}
          >
            <div className="mi-estudio__pantalla-toast-contenido">
              <i className="fas fa-expand" />
              <span>
                Pantalla compelta
              </span>
            </div>
            <div className="mi-estudio__pantalla-toast-acciones">
              <button
                type="button"
                className="mi-estudio__pantalla-toast-btn"
                onClick={() => {
                  toggleFullscreen();
                  cerrarPantallaToast();
                }}
              >
                Activar
              </button>
              <button
                type="button"
                className="mi-estudio__pantalla-toast-close"
                onClick={
                  cerrarPantallaToast
                }
                aria-label="Cerrar"
                title="Cerrar"
              >
                <i className="fas fa-xmark" />
              </button>
            </div>
          </div>
        )}
      {repasoGuardadoMsg && (
        <div
          className={`repaso-toast is-success${repasoGuardadoSaliendo
              ? " is-saliendo"
              : ""
            }`}
        >
          <i className="fas fa-bookmark" />{" "}
          Guardado para repasar
        </div>
      )}
      {sinPreguntaAlerta && (
        <div
          className={`repaso-toast is-top sin-pregunta-alerta${sinPreguntaSaliendo
              ? " is-saliendo"
              : ""
            }`}
        >
          <div className="sin-pregunta-alerta__contenido">
            <i className="fas fa-circle-info" />
            <span>
              {faltaCompletarTeoria
                ? "Dale check a toda la teoría antes de completar el tema"
                : sinSeleccionAlerta
                  ? "Tildá al menos un punto de teoría para ir al examen"
                  : (
                    <>
                      No hay preguntas de "
                      {topicData?.tema ||
                        "este tema"}
                      "
                    </>
                  )}
            </span>
          </div>
          <button
            type="button"
            className="sin-pregunta-alerta__close"
            onClick={() => {
              sinPreguntaTimers.current.forEach(
                clearTimeout
              );
              setSinPreguntaSaliendo(
                false
              );
              setSinPreguntaAlerta(
                false
              );
            }}
            aria-label="Cerrar"
            title="Cerrar"
          >
            <i className="fas fa-xmark" />
          </button>
        </div>
      )}
      <Modal
        open={confirmSalirApp}
        onClose={cancelarSalirApp}
      >
        <h3 className="tema-modal-title">
          ¿Salir de la aplicación?
        </h3>
        <p className="tema-modal-subtitle">
          Vas a salir de la web/aplicación.
          Tu progreso ya quedó guardado.
        </p>
        <div className="tema-modal-actions">
          <button
            type="button"
            className="btn-solid"
            onClick={
              cancelarSalirApp
            }
          >
            Cancelar
          </button>
          <button
            type="button"
            className="btn-outline"
            onClick={
              confirmarSalirApp
            }
          >
            Sí, salir
          </button>
        </div>
      </Modal>
      {confirmAbandonarPregunta && (
        <div
          className="rendirse-modal-overlay"
          onClick={cancelarAbandonarPregunta}
        >
          <div
            className="rendirse-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="rendirse-modal__title">
              Regresar a la teoría
            </h3>
            <p className="rendirse-modal__text">
              ¿Ya te rendiste, perdedor?
            </p>
            <div className="rendirse-modal__actions">
              <button
                type="button"
                className="rendirse-modal__btn is-confirm"
                onClick={cancelarAbandonarPregunta}
              >
                Cancelar
              </button>
              <button
                type="button"
                className="rendirse-modal__btn is-cancel"
                onClick={confirmarAbandonarPregunta}
              >
                Regresar
              </button>
            </div>
          </div>
        </div>
      )}
      <RendirseModal
        abierto={mostrarModalRendirse}
        vidas={vidas}
        onContinuar={() =>
          setMostrarModalRendirse(false)
        }
        onRendirse={() => {
          setMostrarModalRendirse(false);
          rendirsePregunta();
        }}
      />
      <div
        className={`config-overlay ${configOpen ? "" : "is-closed"
          }`}
        aria-hidden={!configOpen}
      >
        <div className="config-overlay__panel">
          {confirmLeave && (
            <div className="config-overlay__confirm animate-bounce">
              Confirmar. Eres un perdedor.
            </div>
          )}
          <div className="config-overlay__row">
            <div className="config-overlay__item">
              <button
                onClick={() =>
                  manejarBotonConfig(
                    "continuar",
                    () => {
                      setConfigOpen(
                        false
                      );
                      setConfirmLeave(
                        false
                      );
                      setBotonArmado(null);
                    }
                  )
                }
                className={`config-overlay__btn ${botonArmado ===
                    "continuar"
                    ? "is-armado"
                    : ""
                  }`}
              >
                <i className="fas fa-play" />
              </button>
              {botonArmado ===
                "continuar" && (
                  <span className="config-overlay__label">
                    Continuar
                  </span>
                )}
            </div>
            <div className="config-overlay__item">
              <button
                onClick={() =>
                  manejarBotonConfig(
                    "pantalla",
                    toggleFullscreen
                  )
                }
                className={`config-overlay__btn ${botonArmado ===
                    "pantalla"
                    ? "is-armado"
                    : ""
                  }`}
              >
                <i
                  className={`fas ${isFullscreen
                      ? "fa-compress"
                      : "fa-expand"
                    }`}
                />
              </button>
              {botonArmado ===
                "pantalla" && (
                  <span className="config-overlay__label">
                    {isFullscreen
                      ? "Minimizar"
                      : "Pantalla Completa"}
                  </span>
                )}
            </div>
            <div className="config-overlay__item">
              <button
                onClick={() =>
                  manejarBotonConfig(
                    "repasar",
                    verPreguntasVistas
                  )
                }
                className={`config-overlay__btn ${botonArmado ===
                    "repasar"
                    ? "is-armado"
                    : ""
                  }`}
              >
                <i className="fas fa-list-check" />
              </button>
              {botonArmado ===
                "repasar" && (
                  <span className="config-overlay__label">
                    Repasar
                  </span>
                )}
            </div>
            <div className="config-overlay__item">
              <button
                onClick={() => {
                  if (confirmLeave)
                    abandonarJuego();
                  else
                    setConfirmLeave(
                      true
                    );
                }}
                className={`config-overlay__btn ${confirmLeave
                    ? "is-armado"
                    : ""
                  }`}
              >
                <i className="fas fa-door-open" />
              </button>
              {confirmLeave && (
                <span className="config-overlay__label">
                  Abandonar
                </span>
              )}
            </div>
            <div className="config-overlay__item">
              <button
                onClick={() =>
                  manejarBotonConfig(
                    "reiniciar",
                    reiniciarTarjetas
                  )
                }
                className={`config-overlay__btn ${botonArmado ===
                    "reiniciar"
                    ? "is-armado"
                    : ""
                  }`}
              >
                <i className="fas fa-rotate-left" />
              </button>
              {botonArmado ===
                "reiniciar" && (
                  <span className="config-overlay__label">
                    Reiniciar
                  </span>
                )}
            </div>
          </div>
        </div>
      </div>
      <div className={wrapClass}>
        {!topicData && (
          <>
            <AppHeader
              section="inicio"
              onAbrirBuscador={() =>
                setSearchOpen(true)
              }
            />
            <div className="mi-estudio__home-screen">
              <section className={`mi-estudio__intro escena escena--${momento}`}>
                <div className="escena__texto">
                  <span className="escena__saludo">
                    {saludo}
                    {nombreInicio ? `, ${nombreInicio}` : ""}
                  </span>
                  <h1>¡Bienvenido a MarcStudy!</h1>
                  <p>
                    Qué bueno tenerte aquí. Cada tema que dominas es un paso
                    más hacia la cima. Hoy puedes dar el siguiente.
                  </p>
                  <button
                    type="button"
                    className="escena__boton"
                    onClick={() =>
                      desplazarSuave(document.getElementById("inicio-estudio"))
                    }
                  >
                    Empezar a estudiar
                  </button>
                </div>

                <svg
                  className="escena__paisaje"
                  viewBox="0 0 1200 420"
                  preserveAspectRatio="xMaxYMax slice"
                  aria-hidden="true"
                >
                  {momento === "noche" ? (
                    <path className="escena__astro" d="M1000 91 A62 62 0 1 0 1039 170 A50 50 0 0 1 1000 91 Z" transform="translate(0 -40)" />
                  ) : (
                    <circle className="escena__astro" cx="980" cy="150" r="62" />
                  )}
                  <path
                    fill="#2f6f8f"
                    opacity="0.55"
                    d="M0 330 180 220 320 300 520 170 700 300 860 200 1200 330V420H0Z"
                  />
                  <path
                    fill="#1f5a73"
                    d="M0 370 240 290 430 360 620 280 880 90 1020 220 1090 190 1200 270V420H0Z"
                  />
                  <path
                    fill="none"
                    stroke="#fff"
                    strokeWidth="3"
                    strokeDasharray="2 12"
                    strokeLinecap="round"
                    d="M640 400C720 340 860 330 830 265S900 170 880 95"
                  />
                  <path stroke="#fff" strokeWidth="4" d="M880 92V40" />
                  <path fill="#f2a65a" d="M882 40 928 54 882 70Z" />
                  <path
                    fill="#143d52"
                    d="M0 390 200 350 420 395 660 372 900 400 1200 355V420H0Z"
                  />
                  <path className="escena__suelo" d="M0 384C200 356 380 408 600 386S1000 358 1200 386V420H0Z" />
                </svg>
              </section>

              <section className="inicio-estudio" id="inicio-estudio">
                <div className="inicio-panel">
                  <article className="inicio-card">
                    <span className="inicio-card__badge">
                      {ultimoTemaInicio ? "En curso" : "Para empezar"}
                    </span>
                    <h2 className="inicio-card__titulo">
                      {ultimoTemaInicio?.tema || "Elige tu primer tema"}
                    </h2>
                    {ultimoTemaInicio ? (
                      <div className="inicio-card__avance">
                        <progress
                          max="100"
                          value={avanceUltimoTema}
                          aria-label="Avance de la lectura"
                        />
                        <span>{avanceUltimoTema}%</span>
                      </div>
                    ) : (
                      <p className="inicio-card__texto">
                        Busca un curso y comienza a estudiar.
                      </p>
                    )}
                    <button
                      type="button"
                      className="inicio-card__enlace"
                      onClick={() => {
                        if (!ultimoTemaInicio) {
                          setSearchOpen(true);
                          return;
                        }
                        seleccionarItem({
                          type: "tema",
                          curso: ultimoTemaInicio.curso,
                          tema: ultimoTemaInicio.tema,
                          archivo: ultimoTemaInicio.archivo
                        });
                      }}
                    >
                      {ultimoTemaInicio ? "Continuar lectura" : "Buscar tema"} →
                    </button>
                  </article>

                  <article className="inicio-card">
                    <h2 className="inicio-card__titulo">
                      <i className="bi bi-bullseye" aria-hidden="true" />
                      Simulacro de Examen
                    </h2>
                    <p className="inicio-card__texto">
                      Pon a prueba tus conocimientos con preguntas cronometradas.
                    </p>
                    <button
                      type="button"
                      className="inicio-card__cta"
                      onClick={() => setSimulacroModalOpen(true)}
                    >
                      Rendir simulacro
                    </button>
                  </article>
                </div>
              </section>
              <SeleccionAreaModal
                open={simulacroModalOpen}
                onClose={() =>
                  setSimulacroModalOpen(
                    false
                  )
                }
                onConfirmar={(area) => {
                  setSimulacroModalOpen(
                    false
                  );
                  navigate(
                    `/examen?area=${area}`
                  );
                }}
              />
            </div>
            {recomendacionesHoyInicio.length > 0 && (
              <div className="mi-estudio__recomendados">
                <div className="">
                  <h3 className="mi-estudio__recomendados-title">
                    temas recomendados 
                  </h3>
                  <div className="mi-estudio__recomendados-grid">
                    {recomendacionesHoyInicio.map((r) => (
                      <div
                        key={`${r.curso}-Turno${r.turno}`}
                        className="mi-estudio__recomendados-curso"
                      >
                        <span className="mi-estudio__recomendados-curso-nombre">
                          {r.curso}
                        </span>
                        <ul className="mi-estudio__recomendados-temas">
                          {r.temas.map((tema, i) => {
                            const itemTema = buscarTemaRecomendado(
                              r.curso,
                              tema
                            );
                            return (
                              <li key={`${tema}-${i}`}>
                                {itemTema ? (
                                  <button
                                    type="button"
                                    className="mi-estudio__recomendados-tema-btn"
                                    onClick={() =>
                                      seleccionarItem(itemTema)
                                    }
                                  >
                                    {tema}
                                  </button>
                                ) : (
                                  <span className="mi-estudio__recomendados-tema-vacio">
                                    {tema}
                                    <small>Próximamente</small>
                                  </span>
                                )}
                              </li>
                            );
                          })}
                        </ul>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
            <div className="mi-estudio__unirse">
              <div className="mi-estudio__unirse-info">
                <h3>Reta a un amigo</h3>
                <p>
                  Crea una partida desde los ejercicios de un tema, o únete con
                  el código que te pasó tu rival.
                </p>
              </div>
              <button
                type="button"
                className="duelo-btn duelo-btn--destacado"
                onClick={() => setDueloInicioAbierto(true)}
              >
                <i className="bi bi-people" /> Unirme a una partida
              </button>
            </div>
            <DueloModal
              open={dueloInicioAbierto}
              onClose={() => setDueloInicioAbierto(false)}
              vistaInicial="unirse"
            />
            <div className="mi-estudio__below">
              <WelcomeSection
                onSelectTema={seleccionarItem}
                temasCompletadosLista={(() => {
                  try {
                    return JSON.parse(
                      localStorage.getItem("temasCompletados") || "[]"
                    );
                  } catch {
                    return [];
                  }
                })()}
              />
            </div>
          </>
        )}
        {topicData?.secciones && stage !== "finished" && (
          <div className="ingles-page">
            <InglesNivelView
              key={topicData.archivo}
              nivel={{
                id: topicData.id,
                archivo:
                  topicData.archivo
              }}
              datosIniciales={topicData}
              progreso={progresoIngles}
              alGuardar={
                guardarResultadoIngles
              }
              alVolver={() =>
                setTopicData(null)
              }
            />
          </div>
        )}
        {topicData?.leccion && stage !== "finished" && (
          <LeccionInglesa
            key={topicData.archivo}
            data={topicData}
            onSalir={() =>
              setTopicData(null)
            }
            onSiguiente={(() => {
              const pos =
                temasDelCurso.findIndex(
                  (x) =>
                    x.archivo ===
                    topicData.archivo
                );
              const sig =
                temasDelCurso[pos + 1];
              return sig
                ? () =>
                  abrirTema({
                    curso:
                      topicData.curso,
                    tema: sig.tema,
                    archivo:
                      sig.archivo
                  })
                : null;
            })()}
          />
        )}
        {topicData &&
          !topicData.leccion &&
          !topicData.secciones &&
          (stage === "theory" ||
            stage === "question") && (
            <div className="mi-estudio__stage">
              {stage === "question" &&
                !modoExamenTema && (
                  <div className="mi-estudio__hud-wrap animate-fade-in">
                    <Hud
                      current={
                        progresoPregunta.current
                      }
                      total={
                        progresoPregunta.total
                      }
                      correct={score}
                      wrong={wrongCount}
                      vidas={vidas}
                      estrellas={
                        (APP_PAGO && tieneLicencia())
                          ? estrellasJuegoActuales
                          : undefined
                      }
                      onRendirse={() =>
                        setMostrarModalRendirse(
                          true
                        )
                      }
                    />
                  </div>
                )}
              {stage === "theory" &&
                flatPuntos.length > 0 && (
                  <div className="mi-estudio__theory-wrap">
                    <div
                      className="teoria-buscador-wrap"
                    >
                      {mostrarBarraTeoria && (
                        <div
                          className="teoria-chat"
                          role="dialog"
                          aria-label="Buscar en la teoría"
                        >
                          <div className="teoria-chat__head">
                            {volverChat && (
                              <button
                                type="button"
                                className="teoria-chat__close"
                                onClick={volverChat}
                                aria-label="Volver"
                                title="Volver"
                              >
                                <i className="fa-solid fa-arrow-left" />
                              </button>
                            )}
                            <span className="teoria-chat__title">
                              Buscar en la teoría
                            </span>
                            <button
                              type="button"
                              className="teoria-chat__close"
                              onClick={() =>
                                setMostrarBarraTeoria(
                                  false
                                )
                              }
                              aria-label="Cerrar buscador"
                              title="Cerrar"
                            >
                              <i className="fa-solid fa-xmark" />
                            </button>
                          </div>
                          <div className="teoria-chat__body">
                            <TheorySearchBar
                              modoChat
                              ayudaInicial
                              animarEntrada
                              onVolverDisponible={(fn) =>
                                setVolverChat(() => fn)
                              }
                              onPedirExamen={
                                pedirExamenChatGpt
                              }
                              consulta={{
                                curso: topicData?.curso || "",
                                tema: topicData?.tema || ""
                              }}
                              placeholder="Escribe lo que buscas..."
                              flatPuntos={
                                puntosTeoria
                              }
                              temasDelCurso={
                                temasDelCursoActual
                              }
                              temaActual={
                                topicData?.tema || ""
                              }
                              onCargarTema={
                                cargarPuntosTema
                              }
                              onSelect={(sel) => {
                                setMostrarBarraTeoria(
                                  false
                                );
                                if (
                                  sel.temaTemporal &&
                                  sel.temaTemporal.archivo !==
                                  topicData?.archivo
                                ) {
                                  pedirAbrirTema(
                                    sel.temaTemporal
                                  );
                                  return;
                                }
                                seleccionarItem({
                                  type: "contenido",
                                  ...sel
                                });
                              }}
                            />
                          </div>
                        </div>
                      )}
                      {!mostrarBarraTeoria && (
                        <button
                          type="button"
                          className="teoria-buscador-flotante"
                          onClick={() =>
                            setMostrarBarraTeoria(
                              true
                            )
                          }
                          aria-label="Abrir buscador"
                          title="Abrir buscador"
                        >
                          <i className="fa-solid fa-robot" />
                        </button>
                      )}
                    </div>
                    <div className="teoria-articulo-web">
                      {seccionActual && (
                        <>
                          <h3 className="teoria-etiqueta">
                            {
                              seccionActual.titulo
                            }
                          </h3>
                          {seccionActual.puntos.map(
                            (punto, i) => (
                              <div
                                key={
                                  punto.id
                                }
                                id={`punto-${punto.id}`}
                                className="arcade-game-container teoria-card-unica"
                              >
                                <div className="arcade-grid" />
                                <div className="teoria-card-unica__inner">
                                  <div className="teoria-punto__fila">
                                    <div>
                                      <input
                                        type="checkbox"
                                        id={`checkbox-${punto.id}`}
                                        className={`teoria-etiqueta-checkbox${textosCompletados.includes(
                                          punto.id
                                        )
                                            ? " is-completado"
                                            : ""
                                          }`}
                                        checked={textosSeleccionados.includes(
                                          punto.id
                                        )}
                                        onChange={() => {
                                          const puntoId =
                                            punto.id;
                                          if (
                                            textosCompletados.includes(
                                              puntoId
                                            )
                                          ) {
                                            return;
                                          }
                                          setTextosSeleccionados(
                                            (prev) => {
                                              const newSelection =
                                                prev.includes(
                                                  puntoId
                                                )
                                                  ? prev.filter(
                                                    (
                                                      t
                                                    ) =>
                                                      t !==
                                                      puntoId
                                                  )
                                                  : [
                                                    ...prev,
                                                    puntoId
                                                  ];
                                              const idsTeoriaNormal =
                                                flatPuntos
                                                  .filter(
                                                    (
                                                      p
                                                    ) =>
                                                      p.seccionTitulo !==
                                                      "Ejercicios"
                                                  )
                                                  .map(
                                                    (
                                                      p
                                                    ) =>
                                                      p.id
                                                  );
                                              if (
                                                idsTeoriaNormal.length >
                                                0 &&
                                                idsTeoriaNormal.every(
                                                  (
                                                    id
                                                  ) =>
                                                    newSelection.includes(
                                                      id
                                                    )
                                                )
                                              ) {
                                                setMostrarCongratulations(
                                                  true
                                                );
                                              }
                                              return newSelection;
                                            }
                                          );
                                        }}
                                      />
                                      <label
                                        htmlFor={`checkbox-${punto.id}`}
                                        className="teoria-contenido-principal"
                                      >
                                        <GlossaryText
                                          text={
                                            punto.texto
                                          }
                                          glosario={
                                            topicData?.glosario
                                          }
                                        />
                                      </label>
                                    </div>
                                    <button
                                      type="button"
                                      className="teoria-punto__juego"
                                      onClick={() =>
                                        elegirModoEstudio(
                                          "solo_preguntas",
                                          {
                                            seleccionEspecifica:
                                              [punto.id]
                                          }
                                        )
                                      }
                                      title="Preguntas de este texto"
                                      aria-label="Preguntas de este texto"
                                    >
                                      <i className="fa-solid fa-gamepad" />
                                    </button>
                                  </div>
                                  {punto.imagen && (
                                    <div className="teoria-punto__imagen-wrap">
                                      <img
                                        src={
                                          /^(https?:)?\/\//i.test(
                                            punto.imagen
                                          )
                                            ? punto.imagen
                                            : `${import.meta.env.BASE_URL}${String(
                                              punto.imagen
                                            ).replace(
                                              /^\/+/,
                                              ""
                                            )}`
                                        }
                                        alt={
                                          punto.texto ||
                                          "Imagen de la teoría"
                                        }
                                        className="teoria-punto__imagen"
                                        loading="lazy"
                                      />
                                    </div>
                                  )}
                                  {punto.explicacion && (
                                    <div className="teoria-explicacion-extra teoria-explicacion-extra--unida">
                                      <div className="teoria-explicacion-extra__fila">
                                        <div className="teoria-explicacion-extra__texto">
                                          <GlossaryText
                                            text={
                                              punto.explicacion
                                            }
                                            glosario={
                                              topicData?.glosario
                                            }
                                          />
                                        </div>
                                      </div>
                                    </div>
                                  )}
                                </div>
                              </div>
                            )
                          )}
                          <div className="teoria-nav-botones">
                            <button
                              type="button"
                              className="teoria-nav-btn"
                              onClick={() =>
                                setTeoriaVistaIndex(
                                  (i) =>
                                    Math.max(
                                      0,
                                      i - 1
                                    )
                                )
                              }
                              disabled={
                                teoriaVistaIndex ===
                                0
                              }
                              title="Anterior"
                              aria-label="Sección anterior"
                            >
                              <i className="fa-solid fa-arrow-left" />
                            </button>
                            <button
                              type="button"
                              className="teoria-nav-btn teoria-nav-btn--game"
                              onClick={() =>
                                elegirModoEstudio(
                                  "solo_preguntas",
                                  {
                                    seleccionEspecifica:
                                      seccionActual.puntos.map(
                                        (p) =>
                                          p.id
                                      )
                                  }
                                )
                              }
                              title="Ir a las preguntas de esta sección"
                              aria-label="Ir a las preguntas de esta sección"
                            >
                              <i className="fa-solid fa-gamepad" />
                            </button>
                            <button
                              type="button"
                              className="teoria-nav-btn"
                              onClick={() =>
                                setTeoriaVistaIndex(
                                  (i) =>
                                    Math.min(
                                      seccionesAgrupadas.length -
                                      1,
                                      i + 1
                                    )
                                )
                              }
                              disabled={
                                teoriaVistaIndex ===
                                seccionesAgrupadas.length -
                                1
                              }
                              title="Siguiente"
                              aria-label="Sección siguiente"
                            >
                              <i className="fa-solid fa-arrow-right" />
                            </button>
                          </div>
                        </>
                      )}
                      <div className="teoria-acciones-final">
                        <button
                          className={`teoria-boton-examen${examenPreguntas.length >
                              0
                              ? ""
                              : " is-bloqueado"
                            }`}
                          onClick={() =>
                            examenPreguntas.length >
                            0 &&
                            elegirModoEstudio(
                              "solo_preguntas"
                            )
                          }
                          aria-disabled={
                            examenPreguntas.length ===
                            0
                          }
                        >
                          Examen
                        </button>
                        <button
                          className={`teoria-boton-examen teoria-boton-completar${teoriaCompleta
                              ? ""
                              : " is-bloqueado"
                            }`}
                          onClick={
                            intentarCompletarTema
                          }
                          aria-disabled={
                            !teoriaCompleta
                          }
                        >
                          Completar
                        </button>
                      </div>
                      <ExercisesSection
                        temaDuelo={{ curso: topicData?.curso, tema: topicData?.tema, archivo: topicData?.archivo }}
                        examenPreguntas={(
                          topicData?.examen ||
                          []
                        ).filter(
                          (_, i) =>
                            puntosEstables[i]
                              ?.seccionTitulo ===
                            "Ejercicios"
                        )}
                        onModoEstudio={() =>
                          elegirModoEstudio(
                            "solo_preguntas",
                            {
                              soloAdicionales:
                                true
                            }
                          )
                        }
                      />
                    </div>
                  </div>
                )}
              {stage === "question" &&
                modoExamenTema && (
                  <div className="mi-estudio__question-stage">
                    <div className="mi-estudio__question-inner animate-fade-in">
                      <TemaExamenView
                        ref={
                          temaExamenViewRef
                        }
                        preguntas={
                          examenPreguntas
                        }
                        titulos={
                          titulosFinalesExamen
                        }
                        claveTiempo={`tiempoExamenTema_${topicData?.curso}_${topicData?.tema}`}
                        onTerminar={
                          finalizarTemaDesdeExamen
                        }
                        onFaseChange={
                          setFaseExamenTema
                        }
                        onIndiceChange={
                          setIndiceExamenTema
                        }
                        onAbandonar={
                          pedirAbandonarPregunta
                        }
                      />
                    </div>
                  </div>
                )}
              {stage === "question" &&
                !modoExamenTema && (
                  <div className="mi-estudio__question-stage">
                    {countdown > 0 ? (
                      <div className="mi-estudio__countdown-wrap animate-fade-in">
                        <h2 className="mi-estudio__countdown-number">
                          {countdown}
                        </h2>
                        <p className="mi-estudio__countdown-text">
                          Intenta recordar la teoría antes de ver la pregunta...
                        </p>
                      </div>
                    ) : (
                      <div className="mi-estudio__question-inner animate-fade-in">
                        <QuestionCard
                          key={`${repasoQuizActivo
                            ? "repaso-" +
                            repasoQuizPos
                            : isLevelMode
                              ? "nivel-" +
                              nivelIndex
                              : isFlipQuiz
                                ? "flip-" +
                                cardIndex +
                                "-" +
                                quizPos
                                : "teoria-" +
                                cardIndex
                            }-${attemptKey}`}
                          pregunta={
                            preguntaActual
                          }
                          onRespondido={
                            manejarRespuesta
                          }
                          onReintentar={
                            reintentarPregunta
                          }
                          onSiguiente={
                            avanzarCard
                          }
                        />
                      </div>
                    )}
                  </div>
                )}
              {stage === "question" &&
                !modoExamenTema && (
                  <div className="mi-estudio__nav mi-estudio__nav--entrega">
                    <div className="mi-estudio__nav-grupo">
                      <button
                        type="button"
                        onClick={retrocederCard}
                        disabled={esPrimeraPregunta}
                        className={`mi-estudio__nav-btn mi-estudio__nav-btn--texto ${esPrimeraPregunta ? "" : "is-active"
                          }`}
                        title="Anterior"
                      >
                        <i className="fas fa-arrow-left" />
                        Ant.
                      </button>
                      <div className="mi-estudio__nav-right">
                        {(() => {
                          const esUltimo =
                            repasoQuizActivo
                              ? repasoQuizPos ===
                              repasoQuizBatch.length -
                              1
                              : isLevelMode
                                ? nivelIndex ===
                                examenPreguntas.length -
                                1
                                : isFlipQuiz
                                  ? quizPos ===
                                  quizBatch.length -
                                  1
                                  : cardIndex ===
                                  flatPuntos.length -
                                  1;
                          const bloqueado =
                            !canAdvance;
                          return (
                            <>
                              <button
                                onClick={() => {
                                  if (
                                    bloqueado
                                  ) {
                                    mostrarHintBloqueo();
                                    return;
                                  }
                                  avanzarCard();
                                }}
                                aria-disabled={
                                  bloqueado
                                }
                                className={`mi-estudio__nav-btn mi-estudio__nav-btn--texto ${bloqueado ? "" : "is-active"}`}
                                title="Siguiente"
                              >
                                Sig.
                                {esUltimo &&
                                  canAdvance ? (
                                  <i className="fas fa-flag-checkered" />
                                ) : (
                                  <i className="fas fa-arrow-right" />
                                )}
                              </button>
                              {!canAdvance &&
                                !esUltimo &&
                                hintBloqueoVisible && (
                                  <span className="aviso-bloqueo aviso-bloqueo--wrap">
                                    ¡Supera la pregunta para avanzar!
                                  </span>
                                )}
                            </>
                          );
                        })()}
                      </div>
                    </div>
                    <button
                      type="button"
                      className="mi-estudio__entregar-btn"
                      onClick={pedirAbandonarPregunta}
                    >
                      Entregar
                    </button>
                  </div>
                )}
              {stage === "question" &&
                !modoExamenTema &&
                questionResult && (
                  <div className="mi-estudio__explanation-wrap">
                    <ExplanationPanel
                      pregunta={
                        preguntaActual
                      }
                      isCorrect={
                        questionResult.isCorrect
                      }
                      onSiguiente={
                        avanzarCard
                      }
                      onReintentar={
                        reintentarPregunta
                      }
                      rendido={
                        questionResult.rendido
                      }
                      onRendirse={
                        rendirsePregunta
                      }
                      vidas={
                        questionResult.vidasEnEsteIntento ??
                        vidas
                      }
                      vidasActuales={
                        vidas
                      }
                    />
                  </div>
                )}
            </div>
          )}
        {stage === "finished" && (
          <div className="mi-estudio__finished">
            {confirmGuardarRepasoFinal ? (
              <>
                <div className="mi-estudio__finished-emoji animate-bounce">
                  <i className="fas fa-thumbtack" />
                </div>
                <h2 className="mi-estudio__finished-title">
                  ¿Guardar este tema en tus repasos?
                </h2>
                <p className="mi-estudio__finished-sub">
                  Así te va a aparecer en la sección de Repasos para reforzarlo más adelante.
                </p>
                <div className="mi-estudio__finished-btn-row">
                  <button
                    onClick={() =>
                      confirmarGuardarRepasoFinal(
                        true
                      )
                    }
                    className="mi-estudio__finished-btn is-inline"
                  >
                    Sí, guardar
                  </button>
                  <button
                    onClick={() =>
                      confirmarGuardarRepasoFinal(
                        false
                      )
                    }
                    className="mi-estudio__finished-btn is-outline is-inline"
                  >
                    No, gracias
                  </button>
                </div>
              </>
            ) : (
              <>
                <div className="mi-estudio__finished-emoji animate-bounce">
                  <i className="fas fa-trophy" />
                </div>
                <h2 className="mi-estudio__finished-title">
                  {nombreUsuario
                    ? `¡Tema completado, ${nombreUsuario}!`
                    : "¡Tema completado!"}
                </h2>
                <p className="mi-estudio__finished-sub">
                  Excelente trabajo leyendo toda la teoría.
                </p>
                <button
                  onClick={() =>
                    setTemasOpen(true)
                  }
                  className="mi-estudio__finished-btn"
                >
                  Elegir otro tema
                </button>
              </>
            )}
          </div>
        )}
      </div>
      {topicData && (
        <SeenQuestionsModal
          open={seenQuestionsOpen}
          onClose={() =>
            setSeenQuestionsOpen(false)
          }
          preguntasVistas={
            preguntasVistas
          }
          flatPuntos={flatPuntos}
        />
      )}
      <SearchModal
        open={searchOpen}
        onClose={() =>
          setSearchOpen(false)
        }
        onSelect={seleccionarItem}
        contenidoTema={
          stage === "theory"
            ? puntosTeoria
            : []
        }
      />
      {nombreCursoActivo && (
        <TopicsModal
          open={temasOpen}
          onClose={() =>
            setTemasOpen(false)
          }
          curso={nombreCursoActivo}
          temaActual={
            topicData
              ? topicData.tema
              : null
          }
          listaTemas={temasDelCurso}
          onSelectTema={(temaItem) => {
            pedirAbrirTema({
              curso: nombreCursoActivo,
              tema: temaItem.tema,
              archivo:
                temaItem.archivo
            });
          }}
          onCargarPuntos={
            cargarPuntosTema
          }
          onSelectContenido={
            abrirTemaEnPunto
          }
        />
      )}
      <audio
        ref={vidaPerderRef}
        src={`${import.meta.env.BASE_URL}sonidos/vida-perder.mp3`}
        preload="auto"
      />
      <audio
        ref={ceroVidasRef}
        src={`${import.meta.env.BASE_URL}sonidos/cero-vidas.mp3`}
        preload="auto"
      />
      <audio
        ref={alertaNotificacionRef}
        src={`${import.meta.env.BASE_URL}sonidos/notificacion.mp3`}
        preload="auto"
      />
      {alertaVidas === "tres" && (
        <div className="vidas-fullscreen animate-fade-in">
          <div className="vidas-fullscreen__content">
            <h2 className="vidas-fullscreen__title is-tres">
              <i className="fas fa-triangle-exclamation" />{" "}
              3 vidas
            </h2>
            {renderCorazonesVidas()}
            <p className="vidas-fullscreen__sub">
              No te confíes.
            </p>
          </div>
        </div>
      )}
      {alertaVidas === "una" && (
        <div className="vidas-fullscreen animate-fade-in">
          <div className="vidas-fullscreen__content">
            <h2 className="vidas-fullscreen__title is-una">
              <i className="fas fa-fire" />{" "}
              1 vida
            </h2>
            {renderCorazonesVidas()}
            <p className="vidas-fullscreen__sub">
              Última oportunidad.
            </p>
          </div>
        </div>
      )}
      {alertaVidas === "cero" && (
        <div className="vidas-fullscreen animate-fade-in">
          <div className="vidas-fullscreen__content">
            <h1 className="vidas-fullscreen__title-big">
              GAME OVER
            </h1>
            {renderCorazonesVidas()}
            <p className="vidas-fullscreen__sub is-muted">
              Progreso reiniciado.
            </p>
          </div>
        </div>
      )}
      <CongratulationsAlert
        visible={mostrarCongratulations}
        onClose={() =>
          setMostrarCongratulations(
            false
          )
        }
      />
      <ConfirmacionSalida
        open={mostrarConfirmacionSalida}
        onConfirm={
          handleGuardarYSalir
        }
        onSalirSinGuardar={
          handleSalirSinGuardar
        }
        onCancel={
          handleCancelarSalida
        }
      />
    </div>
  );
}