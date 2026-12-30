import { useState, useRef, useMemo, useEffect } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { usePomodoro } from "../../context/PomodoroContext";
import { useLocalStorage } from "../../hooks/useLocalStorage";
import manifest from "../../data/manifest.json";
import { normalizarTexto } from "../../lib/buscador";
import {
  leerProgresoHorario,
  grupoFijoDelDia,
  agregarParCurso,
  diaSegunRecomendacion,
  DIAS_SEMANA,
  DIA_LABELS,
} from "../../lib/horarioProgress";
import { registrarCursoCompletado } from "../../lib/repasoStorage";
import ScheduleEditor from "./ScheduleEditor";
import {
  leerSemana,
  guardarSemana,
  pomodorosBase,
} from "../../lib/scheduleStorage";
import {
  limpiarPomodoroCompartido,
  leerRetorno,
  guardarRetorno,
  guardarTemaCurso,
  leerTemaCurso,
  limpiarTemaCurso,
  guardarCursoActivo,
  leerCursoActivo,
  limpiarCursoActivo,
} from "../../lib/pomodoroShared";
import TemaModal from "../../components/TemaModal";
import Modal from "../../components/Modal";
import AppHeader from "../../components/AppHeader";
import { RelojFlip } from "../../components/RelojPared";
import SearchModal from "../../components/SearchModal";
import { useAtajoBuscador } from "../../hooks/useAtajoBuscador";
import PreguntaAgregarPomodoro from "../../components/PreguntaAgregarPomodoro";
// Los cursos salen del plan recomendado, no del día: el selector de días
// (Lun–Dom) y el título con el nombre del día quedan ocultos.
const MOSTRAR_SELECTOR_DIAS = false;
const POMODORO_MIN = 25;
const REST_MIN = 5;
const DURACIONES_DESCANSO = [5, 10, 15, 20, 25, 30, 35, 40];

// Desplegable propio para elegir los minutos de descanso.
function SelectorDescanso({ valor, opciones, onElegir, disabled }) {
  const [abierto, setAbierto] = useState(false);
  const ref = useRef(null);
  const visible = abierto && !disabled;

  useEffect(() => {
    if (!visible) return;
    const fuera = (e) => !ref.current?.contains(e.target) && setAbierto(false);
    const tecla = (e) => e.key === "Escape" && setAbierto(false);
    document.addEventListener("pointerdown", fuera);
    document.addEventListener("keydown", tecla);
    return () => {
      document.removeEventListener("pointerdown", fuera);
      document.removeEventListener("keydown", tecla);
    };
  }, [visible]);

  return (
    <div className="descanso-select" ref={ref}>
      <button
        type="button"
        className="descanso-select__control"
        onClick={() => setAbierto(!abierto)}
        disabled={disabled}
        aria-expanded={visible}
      >
        <i className="fa-solid fa-mug-hot" aria-hidden="true" />
        <span>{valor ? `Descanso de ${valor} min` : "Descanso sin tiempo"}</span>
        <i className="fa-solid fa-chevron-down" aria-hidden="true" />
      </button>
      {visible && (
        <div className="descanso-select__panel" role="group" aria-label="Minutos de descanso">
          {opciones.map((min) => (
            <button
              type="button"
              key={min}
              className={`descanso-select__opcion ${min === valor ? "is-active" : ""}`}
              aria-pressed={min === valor}
              onClick={() => {
                onElegir(min);
                setAbierto(false);
              }}
            >
              <strong>{min}</strong> min
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

const NOMBRE_DIA = {
  lunes: "Lunes",
  martes: "Martes",
  miercoles: "Miércoles",
  jueves: "Jueves",
  viernes: "Viernes",
  sabado: "Sábado",
  domingo: "Domingo",
};
function buildCourseTasks(course) {
  const tasks = [];
  for (let i = 1; i <= course.pomodoros; i++) {
    tasks.push({
      type: "course",
      detail: `Pomodoro ${i} de ${course.pomodoros}`,
      duration: POMODORO_MIN,
    });
    tasks.push({
      type: "rest",
      duration: REST_MIN,
    });
  }
  return tasks;
}
function progressKey(day, subject) {
  return `${day}::${subject}`;
}
// ─────────────────────────────────────────────────────────────────────────
// Borde de la tarjeta de un curso "En curso": un solo trazo continuo que
// se va llenando con el avance del pomodoro que está corriendo (`progreso`,
// de 0 a 1). Cuando empieza el siguiente pomodoro vuelve a vaciarse.
//
// Es un SVG que se mide contra la tarjeta (ResizeObserver) y usa
// pathLength=100 para que el avance sea un porcentaje del perímetro sin
// importar el ancho de la tarjeta.
// ─────────────────────────────────────────────────────────────────────────
const ANILLO_GROSOR = 3;
function AnilloPomodoros({ progreso = 0 }) {
  const ref = useRef(null);
  const [caja, setCaja] = useState({ w: 0, h: 0, r: 12 });
  useEffect(() => {
    const tarjeta = ref.current ? ref.current.parentElement : null;
    if (!tarjeta) return undefined;
    const medir = () => {
      const radio = parseFloat(
        getComputedStyle(tarjeta).borderTopLeftRadius
      );
      setCaja({
        w: tarjeta.offsetWidth,
        h: tarjeta.offsetHeight,
        r: Number.isFinite(radio) ? radio : 12,
      });
    };
    medir();
    const ro = new ResizeObserver(medir);
    ro.observe(tarjeta);
    return () => ro.disconnect();
  }, []);
  const p = Math.min(1, Math.max(0, progreso));
  const largo = p * 100;
  const mitad = ANILLO_GROSOR / 2;
  const rect = {
    x: mitad,
    y: mitad,
    width: Math.max(0, caja.w - ANILLO_GROSOR),
    height: Math.max(0, caja.h - ANILLO_GROSOR),
    rx: Math.max(0, caja.r - mitad),
    pathLength: 100,
    fill: "none",
    strokeWidth: ANILLO_GROSOR,
  };
  // El trazo de un <rect> SVG arranca arriba a la izquierda y va en sentido
  // horario. Se desplaza el inicio al comienzo de la esquina inferior
  // izquierda: el borde se llena subiendo por la izquierda, luego arriba,
  // derecha y abajo.
  const rx = rect.rx;
  const rectoAncho = Math.max(0, rect.width - 2 * rx);
  const rectoAlto = Math.max(0, rect.height - 2 * rx);
  const perimetro = 2 * rectoAncho + 2 * rectoAlto + 2 * Math.PI * rx;
  const inicio =
    perimetro > 0
      ? (((perimetro - Math.PI * rx - rectoAlto) / perimetro) * 100) % 100
      : 0;
  const dash = `${largo} ${100 - largo}`;
  return (
    <svg
      ref={ref}
      className="horario__anillo"
      width={caja.w}
      height={caja.h}
      aria-hidden="true"
    >
      {caja.w > 0 && (
        <>
          <rect className="horario__anillo-track" {...rect} />
          {p > 0 && (
            <rect
              className="horario__anillo-fill"
              {...rect}
              strokeDasharray={dash}
              strokeDashoffset={-inicio}
            />
          )}
          {p > 0 && inicio + largo > 100 + 1e-6 && (
            <rect
              className="horario__anillo-fill"
              {...rect}
              strokeDasharray={dash}
              strokeDashoffset={100 - inicio}
            />
          )}
        </>
      )}
    </svg>
  );
}
export default function HorarioPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const [selectedDay, setSelectedDay] = useState(() => {
    const dias = [
      "domingo",
      "lunes",
      "martes",
      "miercoles",
      "jueves",
      "viernes",
      "sabado",
    ];
    const diaReal = dias[new Date().getDay()];
    return diaSegunRecomendacion(diaReal);
  });
  const [activeCourseIdx, setActiveCourseIdx] = useState(null);
  const [cursoTemporal, setCursoTemporal] = useState(null);
  const [progress, setProgress] = useLocalStorage(
    "horario_task_progress_v1",
    {}
  );
  const [pares, setPares] = useLocalStorage(
    "horario_pares_curso_v1",
    {}
  );
  const [completados, setCompletados] = useLocalStorage(
    "horario_curso_completado_manual_v1",
    {}
  );
  const [pendingCompletarCurso, setPendingCompletarCurso] = useState(null);
  const [confirmarReinicio, setConfirmarReinicio] = useState(false);
  const [mostrarConfirmacionCompletar, setMostrarConfirmacionCompletar] =
    useState(false);
  const [temaDesdeLink, setTemaDesdeLink] = useState(null);
  const [retornoTema, setRetornoTema] = useState(() => leerRetorno());
  const [pendingCourseComplete, setPendingCourseComplete] = useState(null);
  const [temaModalOpen, setTemaModalOpen] = useState(false);
  const [courseCompleteOpen, setCourseCompleteOpen] = useState(false);
  const [manualBreak, setManualBreak] = useState(null);
  const [breakDuration, setBreakDuration] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  useAtajoBuscador(() => {
    if (!editandoCursos) setSearchOpen(true);
  });
  const [cursoRapidoDia, setCursoRapidoDia] = useState(null);
  const [cursoRapidoNombre, setCursoRapidoNombre] = useState("");
  const [temaRapidoElegido, setTemaRapidoElegido] = useState(null);
  const [cursoPickerOpen, setCursoPickerOpen] = useState(false);
  const [eligiendoTemaIdx, setEligiendoTemaIdx] = useState(null);
  const [temaSeleccionadoTmp, setTemaSeleccionadoTmp] = useState(null);
  const [semanaPagina, setSemanaPagina] = useState(0);
  const [temaElegidoParaCurso, setTemaElegidoParaCurso] = useState(null);
  const [cursoRapidoPreparado, setCursoRapidoPreparado] = useState(null);
  const [alarmActive, setAlarmActive] = useState(false);
  const alarmRef = useRef(null);
  const [semanaTemaRapido, setSemanaTemaRapido] = useState(1);
  const [semanaPaginaRapido, setSemanaPaginaRapido] = useState(0);
  // El editor es una pantalla con su propia dirección (/pomodoro?editar=1),
  // así el botón "atrás" vuelve al pomodoro.
  const editandoCursos = searchParams.get("editar") === "1";
  function abrirEditor() {
    setSearchParams({ editar: "1" });
  }
  function cerrarEditor() {
    if (window.history.state?.idx > 0) navigate(-1);
    else setSearchParams({}, { replace: true });
  }
  const [versionPlan, setVersionPlan] = useState(0);

  function cursosDelDia(dia) {
    return grupoFijoDelDia(dia).map((subject) => ({
      subject,
      pomodoros:
        pares[progressKey(dia, subject)] || pomodorosBase(dia, subject),
    }));
  }
  const semanaActual = useMemo(
    () =>
      editandoCursos
        ? Object.fromEntries(
            DIAS_SEMANA.map((d) => [
              d,
              // Solo hoy (o un día que el usuario guardó) trae cursos.
              d === DIAS_SEMANA[(new Date().getDay() + 6) % 7] || leerSemana()[d]
                ? cursosDelDia(d)
                : [],
            ])
          )
        : {},
    [editandoCursos]
  );
  function guardarSemanaEditada(nueva, restaurados = []) {
    const cambiados = DIAS_SEMANA.filter(
      (d) =>
        restaurados.includes(d) ||
        JSON.stringify(nueva[d]) !== JSON.stringify(semanaActual[d])
    );
    if (cambiados.length === 0) return;
    const semana = leerSemana();
    cambiados.forEach((d) => (semana[d] = nueva[d] || []));
    restaurados.forEach((d) => delete semana[d]);
    guardarSemana(semana);
    // Los días cambiados toman los pomodoros nuevos.
    setPares((prev) =>
      Object.fromEntries(
        Object.entries(prev).filter(
          ([k]) => !cambiados.includes(k.split("::")[0])
        )
      )
    );
    setVersionPlan((v) => v + 1);
    // Si cambió el día que se está viendo, se sale del curso abierto: en su
    // posición podría haber ahora otro curso.
    if (cambiados.includes(selectedDay)) setActiveCourseIdx(null);
  }
  const courses = useMemo(
    () => cursosDelDia(selectedDay),
    [selectedDay, pares, completados, versionPlan]
  );
  const activeCourse =
    cursoTemporal ||
    (activeCourseIdx !== null ? courses[activeCourseIdx] : null);
  useEffect(() => {
    const guardado = leerCursoActivo();
    if (guardado && guardado.day === selectedDay) {
      const idx = courses.findIndex(
        (c) => c.subject === guardado.subject
      );
      if (idx !== -1) {
        setActiveCourseIdx(idx);
      }
    }
  }, []);
  useEffect(() => {
    if (activeCourse) {
      guardarCursoActivo(selectedDay, activeCourse.subject);
    } else {
      limpiarCursoActivo();
    }
  }, [activeCourse, selectedDay]);
  useEffect(() => {
    let timer;
    if (courseCompleteOpen) {
      timer = setTimeout(() => {
        cerrarCourseComplete();
      }, 7000);
    }
    return () => {
      if (timer) clearTimeout(timer);
    };
  }, [courseCompleteOpen]);
  useEffect(() => {
    if (!mostrarConfirmacionCompletar) return;
    const timer = setTimeout(() => {
      setMostrarConfirmacionCompletar(false);
    }, 3000);
    return () => clearTimeout(timer);
  }, [mostrarConfirmacionCompletar]);
  useEffect(() => {
    if (!confirmarReinicio) return;
    const timer = setTimeout(() => {
      setConfirmarReinicio(false);
    }, 3000);
    return () => clearTimeout(timer);
  }, [confirmarReinicio]);
  const activeTasks = useMemo(
    () => (activeCourse ? buildCourseTasks(activeCourse) : []),
    [activeCourse]
  );
  function volverAlTema() {
    if (!retornoTema) return;
    navigate(`/?q=${encodeURIComponent(retornoTema)}`);
  }
  function limpiarRetornoActual() {
    setRetornoTema(null);
    setTemaDesdeLink(null);
    guardarRetorno("");
  }
  function getTaskIndex(day, subject) {
    return progress[progressKey(day, subject)] || 0;
  }
  function getDonePomodoros(day, subject, pomodoros) {
    const tasks = buildCourseTasks({ pomodoros });
    const idx = getTaskIndex(day, subject);
    return tasks
      .slice(0, idx)
      .filter((t) => t.type === "course")
      .length;
  }
  const pomodoro = usePomodoro();
  // La pregunta "¿añadir otro pomodoro?" la decide PomodoroContext (así
  // también sale desde otras secciones); aquí solo se muestra y se responde.
  const preguntaAgregar = pomodoro.preguntaAgregar;
  const {
    secondsLeft,
    totalSeconds,
    isRunning,
  } = pomodoro;
  const reset = pomodoro.reiniciar;
  const currentTaskDuration =
    totalSeconds > 0
      ? totalSeconds / 60
      : activeCourse
        ? activeTasks[
            getTaskIndex(selectedDay, activeCourse.subject)
          ]?.duration || POMODORO_MIN
        : manualBreak || POMODORO_MIN;
  const progressPct =
    totalSeconds > 0
      ? Math.min(
          100,
          Math.max(
            0,
            Math.round(
              ((totalSeconds - secondsLeft) / totalSeconds) * 100
            )
          )
        )
      : 0;
  function apagarAlarma() {
    const audios = document.querySelectorAll("audio");
    audios.forEach((audio) => {
      try {
        audio.pause();
        audio.currentTime = 0;
        audio.muted = true;
      } catch {}
    });
    setAlarmActive(false);
  }
  function handleAlarmEnded() {
    setAlarmActive(false);
    if (alarmRef.current) {
      alarmRef.current.muted = false;
      alarmRef.current.currentTime = 0;
    }
  }
  function detenerYReiniciar(duration) {
    apagarAlarma();
    if (isRunning) {
      pomodoro.pausar();
    }
    if (alarmRef.current) {
      alarmRef.current.muted = false;
    }
    reset(duration);
  }
  function resetConSync(duration) {
    apagarAlarma();
    if (alarmRef.current) {
      alarmRef.current.muted = false;
    }
    reset(duration);
  }
  function iniciarConSync() {
    apagarAlarma();
    const taskIndex = activeCourse
      ? getTaskIndex(selectedDay, activeCourse.subject)
      : null;
    if (activeCourse && !activeTasks[taskIndex]) {
      setActiveCourseIdx(null);
      return;
    }
    const label = activeCourse
      ? `${activeCourse.subject} · ${
          activeTasks[taskIndex]?.type === "rest"
            ? "Descanso"
            : activeTasks[taskIndex]?.detail || ""
        }`
      : cursoRapidoPreparado
        ? `${cursoRapidoPreparado} · Pomodoro 1 de 4`
        : manualBreak
          ? `Descanso de ${manualBreak} min`
          : "";
    pomodoro.iniciar(
      null,
      label,
      activeCourse
        ? activeCourse.subject
        : cursoRapidoPreparado || "",
      activeCourse
        ? selectedDay
        : cursoRapidoPreparado
          ? selectedDay
          : ""
    );
    // Si el pomodoro se inició desde un tema, volver a ese tema. El
    // cronómetro sigue corriendo en segundo plano (PomodoroContext).
    if (temaDesdeLink?.tema && retornoTema) {
      volverAlTema();
    }
    if (cursoRapidoPreparado) {
      setCursoRapidoPreparado(null);
    }
    if (temaElegidoParaCurso) {
      const tema =
        typeof temaElegidoParaCurso === "string"
          ? temaElegidoParaCurso
          : temaElegidoParaCurso.tema;
      setTemaElegidoParaCurso(null);
      navigate(`/?q=${encodeURIComponent(tema)}`);
    }
  }
  function pausarConSync() {
    pomodoro.pausar();
  }
  useEffect(() => {
    function handleGlobalKeyDown(e) {
      if (
        searchOpen ||
        eligiendoTemaIdx !== null ||
        cursoRapidoDia ||
        temaModalOpen ||
        courseCompleteOpen ||
        preguntaAgregar
      ) {
        return;
      }
      const activeTag = document.activeElement
        ? document.activeElement.tagName
        : "";
      if (
        ["INPUT", "TEXTAREA", "SELECT", "BUTTON"].includes(
          activeTag
        )
      ) {
        return;
      }
      if (e.code === "Space") {
        e.preventDefault();
        if (isRunning) {
          pausarConSync();
        } else if (activeCourse || manualBreak) {
          iniciarConSync();
        }
      }
    }
    window.addEventListener("keydown", handleGlobalKeyDown);
    return () =>
      window.removeEventListener(
        "keydown",
        handleGlobalKeyDown
      );
  }, [
    isRunning,
    activeCourse,
    manualBreak,
    searchOpen,
    eligiendoTemaIdx,
    cursoRapidoDia,
    temaModalOpen,
    courseCompleteOpen,
    preguntaAgregar,
  ]);
  function handleTaskComplete({
    day,
    subject,
    completado,
  } = {}) {
    limpiarPomodoroCompartido();
    if (alarmRef.current) {
      const audio = alarmRef.current;
      audio.muted = false;
      audio.volume = 1.0;
      audio.currentTime = 0;
      // Se marca activa de inmediato (y no cuando play() resuelve) para que
      // la pregunta de "añadir otro pomodoro" espere desde el primer
      // instante a que apagues la alarma.
      setAlarmActive(true);
      audio.play().catch(() => setAlarmActive(false));
    }
    if (!subject) {
      setManualBreak(null);
      return;
    }
    const progresoActual = leerProgresoHorario();
    setProgress(progresoActual);
    if (completado) {
      const course = courses.find(
        (c) => c.subject === subject
      );
      const pomodorosCompletados = course
        ? buildCourseTasks({ pomodoros: course.pomodoros })
            .slice(
              0,
              progresoActual[
                progressKey(day, subject)
              ] || 0
            )
            .filter((t) => t.type === "course").length
        : 0;
      const temaGuardadoCurso = leerTemaCurso(
        day,
        subject
      );
      limpiarTemaCurso(day, subject);
      setPendingCourseComplete({
        subject,
        day,
        pomodorosCompletados,
        tema: temaGuardadoCurso || "",
      });
      setCourseCompleteOpen(true);
      setActiveCourseIdx(null);
      return;
    }
    if (
      activeCourse &&
      activeCourse.subject === subject &&
      selectedDay === day
    ) {
      const idx =
        progresoActual[progressKey(day, subject)] || 0;
      const siguiente = activeTasks[idx];
      if (siguiente) {
        // El descanso ya lo deja listo PomodoroContext (sin iniciarlo).
        if (siguiente.type !== "rest") {
          resetConSync(siguiente.duration);
        }
      }
    }
  }
  useEffect(() => {
    pomodoro.registrarOnComplete(handleTaskComplete);
    return () => {
      if (pomodoro.cancelarOnComplete) {
        pomodoro.cancelarOnComplete();
      } else {
        pomodoro.registrarOnComplete(null);
      }
    };
  });
  function abrirCurso(idx) {
    setManualBreak(null);
    setActiveCourseIdx(idx);
  }
  function abrirOPedirTema(idx) {
    const course = courses[idx];
    const isComplete = course
      ? !!completados[
          progressKey(selectedDay, course.subject)
        ]
      : false;
    const temaGuardado = course
      ? leerTemaCurso(selectedDay, course.subject)
      : null;
    // Hay un pomodoro en marcha (corriendo o a medias) de OTRO curso: aunque
    // este curso ya tenga tema guardado, se pide el tema de nuevo. Al aceptar,
    // el cronómetro se detiene y se reinicia con la duración de este curso.
    const otroCursoEnMarcha =
      !!pomodoro.subject &&
      normalizarTexto(pomodoro.subject) !==
        normalizarTexto(course?.subject || "") &&
      (isRunning ||
        (pomodoro.secondsLeft > 0 &&
          pomodoro.secondsLeft < pomodoro.totalSeconds));
    if (isComplete || (temaGuardado && !otroCursoEnMarcha)) {
      abrirCurso(idx);
      return;
    }
    pedirTemaYAbrirCurso(idx);
  }
  function pedirTemaYAbrirCurso(idx) {
    setEligiendoTemaIdx(idx);
    setTemaSeleccionadoTmp(null);
  }
  function marcarTemaTmp(tema) {
    setTemaSeleccionadoTmp(tema);
  }
  function aceptarTemaDeCurso() {
    if (!temaSeleccionadoTmp) return;
    const idx = eligiendoTemaIdx;
    const tema = temaSeleccionadoTmp;
    const course = courses[idx];
    guardarRetorno(tema);
    setRetornoTema(tema);
    if (course) {
      guardarTemaCurso(
        selectedDay,
        course.subject,
        tema
      );
    }
    setEligiendoTemaIdx(null);
    setTemaElegidoParaCurso({
      tema,
    });
    setTemaSeleccionadoTmp(null);
    abrirCurso(idx);
    if (course) {
      const tasks = buildCourseTasks(course);
      const taskIdx = getTaskIndex(
        selectedDay,
        course.subject
      );
      if (tasks[taskIdx]) {
        detenerYReiniciar(tasks[taskIdx].duration);
      }
    }
  }
  function iniciarDescansoManual(minutos) {
    apagarAlarma();
    setActiveCourseIdx(null);
    setManualBreak(minutos);
    detenerYReiniciar(minutos);
  }
  function cambiarDuracionDescanso(minutos) {
    setBreakDuration(minutos);
    setManualBreak(minutos);
    if (!isRunning) {
      resetConSync(minutos);
    }
  }
  function elegirCursoRapido(dia, nombreCurso) {
    setCursoPickerOpen(false);
    setCursoRapidoDia(dia);
    setCursoRapidoNombre(nombreCurso);
    setTemaRapidoElegido(null);
  }
  function cancelarCursoRapido() {
    setCursoRapidoDia(null);
    setCursoRapidoNombre("");
    setTemaRapidoElegido(null);
  }
  function confirmarCursoRapido() {
    if (
      !cursoRapidoDia ||
      !cursoRapidoNombre ||
      !temaRapidoElegido
    ) {
      return;
    }
    apagarAlarma();
    setActiveCourseIdx(null);
    setManualBreak(null);
    setCursoRapidoPreparado(cursoRapidoNombre);
    guardarRetorno(temaRapidoElegido);
    setRetornoTema(temaRapidoElegido);
    guardarTemaCurso(
      cursoRapidoDia,
      cursoRapidoNombre,
      temaRapidoElegido
    );
    setTemaElegidoParaCurso({
      tema: temaRapidoElegido,
    });
    detenerYReiniciar(POMODORO_MIN);
    cancelarCursoRapido();
  }
  function cerrarCourseComplete() {
    setCourseCompleteOpen(false);
    if (!pendingCourseComplete) return;
    const vieneConTema =
      temaDesdeLink &&
      temaDesdeLink.curso.toLowerCase() ===
        pendingCourseComplete.subject.toLowerCase();
    registrarCursoCompletado({
      ...pendingCourseComplete,
      tema: vieneConTema
        ? temaDesdeLink.tema
        : pendingCourseComplete.tema || "",
    });
    const key = progressKey(
      pendingCourseComplete.day,
      pendingCourseComplete.subject
    );
    setProgress((prev) => ({
      ...prev,
      [key]: 0,
    }));
    setPares((prev) => ({
      ...prev,
      [key]: pomodorosBase(
        pendingCourseComplete.day,
        pendingCourseComplete.subject
      ),
    }));
    setCompletados((prev) => ({
      ...prev,
      [key]: false,
    }));
    setPendingCourseComplete(null);
  }
  function guardarTema(tema) {
    if (pendingCourseComplete) {
      registrarCursoCompletado({
        ...pendingCourseComplete,
        tema,
      });
    }
    setPendingCourseComplete(null);
    setTemaModalOpen(false);
  }
  function pedirReiniciarCurso() {
    if (!activeCourse) return;
    if (!confirmarReinicio) {
      setConfirmarReinicio(true);
      return;
    }
    const key = progressKey(
      selectedDay,
      activeCourse.subject
    );
    setProgress((prev) => ({
      ...prev,
      [key]: 0,
    }));
    setPares((prev) => ({
      ...prev,
      [key]: pomodorosBase(selectedDay, activeCourse.subject),
    }));
    setCompletados((prev) => ({
      ...prev,
      [key]: false,
    }));
    detenerYReiniciar(POMODORO_MIN);
    setConfirmarReinicio(false);
  }
  function agregarPomodoroCurso(day, subject) {
    agregarParCurso(day, subject);
    setPares((prev) => ({
      ...prev,
      [progressKey(day, subject)]:
        (prev[progressKey(day, subject)] ||
          pomodorosBase(day, subject)) + 1,
    }));
  }
  function responderAgregarPomodoro(agregar) {
    if (agregar && preguntaAgregar) {
      agregarPomodoroCurso(
        preguntaAgregar.day,
        preguntaAgregar.subject
      );
    }
    pomodoro.cerrarPreguntaAgregar();
  }
  function completarCurso(day, subject) {
    setPendingCompletarCurso(null);
    setMostrarConfirmacionCompletar(false);
    if (
      isRunning &&
      pomodoro.subject === subject &&
      pomodoro.day === day
    ) {
      pomodoro.pausar();
    }
    const curso = courses.find(
      (c) => c.subject === subject
    );
    const pomodorosCompletados =
      pendingCompletarCurso &&
      pendingCompletarCurso.day === day &&
      pendingCompletarCurso.subject === subject
        ? pendingCompletarCurso.pomodorosCompletados
        : curso
          ? getDonePomodoros(
              day,
              subject,
              curso.pomodoros
            )
          : 0;
    if (
      activeCourse &&
      activeCourse.subject === subject &&
      selectedDay === day
    ) {
      setActiveCourseIdx(null);
    }
    const temaGuardadoCurso = leerTemaCurso(
      day,
      subject
    );
    limpiarTemaCurso(day, subject);
    setCompletados((prev) => ({
      ...prev,
      [progressKey(day, subject)]: true,
    }));
    setPendingCourseComplete({
      subject,
      day,
      pomodorosCompletados,
      tema: temaGuardadoCurso || "",
    });
    setCourseCompleteOpen(true);
  }
  function pedirConfirmarCompletarCurso(day, subject) {
    if (
      pendingCompletarCurso &&
      pendingCompletarCurso.day === day &&
      pendingCompletarCurso.subject === subject
    ) {
      completarCurso(day, subject);
      return;
    }
    const curso = courses.find(
      (c) => c.subject === subject
    );
    const pomodorosCompletados = curso
      ? getDonePomodoros(
          day,
          subject,
          curso.pomodoros
        )
      : 0;
    setPendingCompletarCurso({
      day,
      subject,
      pomodorosCompletados,
    });
    setMostrarConfirmacionCompletar(true);
  }
  const activeTaskIdx = activeCourse
    ? getTaskIndex(
        selectedDay,
        activeCourse.subject
      )
    : 0;
  useEffect(() => {
    const cursoParam = searchParams.get("curso");
    const temaParam = searchParams.get("tema");
    const cursoObjetivo =
      cursoParam || (isRunning ? pomodoro.subject : null);
    if (!cursoObjetivo) return;
    // Como los cursos salen del plan (iguales todos los días), recorrer
    // DIAS_SEMANA desde "lunes" elegía siempre "lunes". El cronómetro
    // guarda el día real con el que arrancó, y al terminar se compara con
    // selectedDay: si no coincidían, no se iniciaba el descanso ni se leía
    // el progreso correcto. Se prueba primero el día del cronómetro (si
    // está corriendo) o el día actual.
    const diaPreferido =
      isRunning && pomodoro.day ? pomodoro.day : selectedDay;
    const diasOrdenados = [
      diaPreferido,
      ...DIAS_SEMANA.filter((d) => d !== diaPreferido),
    ];
    let encontrado = false;
    for (const dia of diasOrdenados) {
      const lista = cursosDelDia(dia);
      const idx = lista.findIndex(
        (c) =>
          normalizarTexto(c.subject) ===
          normalizarTexto(cursoObjetivo)
      );
      if (idx !== -1) {
        setSelectedDay(dia);
        setActiveCourseIdx(idx);
        encontrado = true;
        setCursoTemporal(null);
        if (cursoParam) {
          setTemaDesdeLink({
            curso: cursoParam,
            tema: temaParam || "",
          });
          if (temaParam) {
            guardarRetorno(temaParam);
            setRetornoTema(temaParam);
            // Recordar el tema de este curso para hoy: así, al salir con la
            // flecha y volver a entrar, no se pide elegir el tema otra vez.
            guardarTemaCurso(dia, lista[idx].subject, temaParam);
          }
        }
        const mismoCursoCorriendo =
          isRunning &&
          normalizarTexto(pomodoro.subject || "") ===
            normalizarTexto(cursoObjetivo);
        if (!mismoCursoCorriendo) {
          const tasks = buildCourseTasks(lista[idx]);
          const taskIdx =
            progress[
              progressKey(dia, lista[idx].subject)
            ] || 0;
          if (taskIdx < tasks.length) {
            resetConSync(tasks[taskIdx].duration);
          }
        }
        break;
      }
    }
    if (!encontrado && cursoParam) {
      // Curso del tema que no está en el plan: se estudia como sesión
      // temporal de hoy. No se añade al plan ni a los cursos recomendados.
      const temporal = { subject: cursoParam, pomodoros: 1 };
      setActiveCourseIdx(null);
      setCursoTemporal(temporal);
      const tareas = buildCourseTasks(temporal);
      if (tareas.length) resetConSync(tareas[0].duration);
    }
  }, []);
  return (
    <div className="horario">
      <AppHeader
        section={activeCourse ? "pomodoroCurso" : "pomodoro"}
        onAbrirBuscador={() => setSearchOpen(true)}
        opcionesMenu={
          isRunning
            ? []
            : [
                {
                  label: "Cambiar cursos",
                  icon: "fa-solid fa-right-left",
                  onClick: abrirEditor,
                },
              ]
        }
      />
      <ScheduleEditor
        open={editandoCursos}
        horarioInicial={semanaActual}
        onGuardar={guardarSemanaEditada}
        onCerrar={cerrarEditor}
      />
      <main className="horario__main" inert={editandoCursos}>
        <section className="horario__timer-section">
          {MOSTRAR_SELECTOR_DIAS && (
            <div className="horario__day-tabs">
              <div className="horario__day-row">
                {DIAS_SEMANA.map((dia) => (
                  <button
                    key={dia}
                    onClick={() => {
                      setSelectedDay(dia);
                      setActiveCourseIdx(null);
                    }}
                    className={`horario__day-btn ${
                      selectedDay === dia ? "is-active" : ""
                    }`}
                  >
                    {DIA_LABELS[dia]}
                  </button>
                ))}
              </div>
            </div>
          )}
          <div className="horario__timer-card">
            {activeCourse && retornoTema && (
              <button
                type="button"
                onClick={volverAlTema}
                className="horario__btn-volver-tema horario__btn-volver-tema--timer"
              >
                <i className="fas fa-arrow-left" />
                <span className="horario__btn-volver-tema-texto">
                  Regresar a: "{retornoTema}"
                </span>
              </button>
            )}
            <div className="horario__timer-center">
              {!activeCourse && manualBreak && (
                <p className="horario__timer-label">
                  Descanso de {manualBreak} min
                </p>
              )}
              <RelojFlip segundos={secondsLeft} />
              <div className="horario__progress-track">
                <div
                  className="horario__progress-fill"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>
            <div className="horario__timer-controls">
              <div className="horario__timer-btn-row">
                <button
                  onClick={iniciarConSync}
                  disabled={
                    (!activeCourse && !manualBreak) ||
                    isRunning
                  }
                  className="horario__btn is-start"
                >
                  <i className="fas fa-play" /> Iniciar
                </button>
                <button
                  onClick={pausarConSync}
                  disabled={!isRunning}
                  className="horario__btn is-pause"
                >
                  <i className="fas fa-pause" /> Pausar
                </button>
                <button
                  onClick={() =>
                    resetConSync(currentTaskDuration)
                  }
                  disabled={!isRunning}
                  className="horario__btn-reset"
                >
                  <i className="fas fa-rotate-left" />
                </button>
              </div>
            </div>
          </div>
        </section>
        <section className="horario__side-section">
          <div className="horario__courses-card">
            {(MOSTRAR_SELECTOR_DIAS || activeCourse) && (
              <div className="horario__courses-header">
                <div className="horario__courses-header-left">
                  {activeCourse && (
                    <button
                      onClick={() => setActiveCourseIdx(null)}
                      className="horario__back-course"
                    >
                      <i className="fas fa-arrow-left" />
                    </button>
                  )}
                  {activeCourse && (
                    <h3 className="horario__active-course-name">
                      {activeCourse.subject}
                    </h3>
                  )}
                  {MOSTRAR_SELECTOR_DIAS && (
                    <div>
                      <h3 className="horario__day-title">
                        {NOMBRE_DIA[selectedDay]}
                      </h3>
                    </div>
                  )}
                </div>
              </div>
            )}
            {!activeCourse && (
              <div className="horario__course-list">
                {courses.map((c, idx) => {
                  const done = getDonePomodoros(
                    selectedDay,
                    c.subject,
                    c.pomodoros
                  );
                  const isComplete =
                    !!completados[
                      progressKey(
                        selectedDay,
                        c.subject
                      )
                    ];
                  // Un curso ya iniciado (cronómetro corriendo o con tiempo
                  // avanzado) cuenta como "En curso" aunque todavía no haya
                  // terminado su primer pomodoro.
                  const cursoEnMarcha =
                    normalizarTexto(pomodoro.subject || "") ===
                      normalizarTexto(c.subject) &&
                    pomodoro.day === selectedDay &&
                    (isRunning ||
                      pomodoro.secondsLeft < pomodoro.totalSeconds);
                  const enCurso =
                    !isComplete && (done > 0 || cursoEnMarcha);
                  const statusText = isComplete
                    ? "Completado"
                    : enCurso
                      ? "En curso"
                      : "No iniciado";
                  // Índice de tarea par = pomodoro; impar = descanso. Solo
                  // el pomodoro (no el descanso) llena el borde en vivo.
                  const enPomodoro =
                    cursoEnMarcha &&
                    getTaskIndex(selectedDay, c.subject) % 2 === 0;
                  const parcial =
                    enPomodoro && totalSeconds > 0
                      ? Math.min(
                          1,
                          Math.max(
                            0,
                            (totalSeconds - secondsLeft) /
                              totalSeconds
                          )
                        )
                      : 0;
                  return (
                    <div
                      key={idx}
                      role="button"
                      tabIndex={0}
                      onClick={() =>
                        abrirOPedirTema(idx)
                      }
                      onKeyDown={(e) => {
                        if (
                          e.key === "Enter" ||
                          e.key === " "
                        ) {
                          e.preventDefault();
                          abrirOPedirTema(idx);
                        }
                      }}
                      className={`horario__course-item ${
                        isComplete ? "is-complete" : ""
                      } ${enCurso ? "is-active" : ""} ${
                        cursoEnMarcha && isRunning ? "is-running" : ""
                      }`}
                    >
                      {enCurso && (
                        <AnilloPomodoros progreso={parcial} />
                      )}
                      <div className="horario__course-top">
                        <div className="horario__course-tags">
                          <h4 className="horario__course-name">
                            {c.subject}
                          </h4>
                        </div>
                        <div className="horario__course-actions">
                          {isComplete ? (
                            <i className="fas fa-check horario__check-icon" />
                          ) : (
                            <i className="fas fa-chevron-right horario__chevron-icon" />
                          )}
                        </div>
                      </div>
                      <div className="horario__course-progress">
                        <div className="horario__mini-track horario__mini-track--tramos">
                          {Array.from(
                            { length: c.pomodoros },
                            (_, i) => {
                              const llenado =
                                i < done
                                  ? 1
                                  : i === done
                                    ? parcial
                                    : 0;
                              return (
                                <div
                                  key={i}
                                  className="horario__mini-tramo"
                                >
                                  <div
                                    className="horario__mini-fill"
                                    style={{
                                      width: `${llenado * 100}%`,
                                    }}
                                  />
                                </div>
                              );
                            }
                          )}
                        </div>
                        <span className="horario__course-count">
                          {done}/{c.pomodoros} 🍅
                        </span>
                      </div>
                      <p className="horario__course-status">
                        {statusText}
                      </p>
                    </div>
                  );
                })}
                <div className="horario__rest-row">
                  <div className="horario__rest-select">
                    <div className="horario__rest-info">
                      <p className="horario__rest-message">
                        Elige la duración de tu descanso
                      </p>
                    </div>
                    <SelectorDescanso
                      valor={breakDuration}
                      opciones={DURACIONES_DESCANSO}
                      onElegir={cambiarDuracionDescanso}
                      disabled={isRunning}
                    />
                  </div>
                </div>
              </div>
            )}
            {activeCourse && (
              <>
                <div className="horario__task-list">
                  {activeTasks.map((task, index) => {
                    const isActive =
                      index === activeTaskIdx;
                    const isPast =
                      index < activeTaskIdx;
                    if (task.type === "course") {
                      return (
                        <div
                          key={index}
                          className="horario__task-row"
                        >
                          <div
                            className={`horario__task-dot ${
                              isPast ? "is-past" : ""
                            }`}
                          >
                            {isPast ? (
                              <i className="fas fa-check horario__task-check-icon" />
                            ) : (
                              <span>
                                {Math.floor(index / 2) +
                                  1}
                              </span>
                            )}
                          </div>
                          <div
                            className={`horario__task-box ${
                              isPast ? "is-past" : ""
                            } ${
                              isActive ? "is-active" : ""
                            }`}
                          >
                            <div className="horario__task-box-top">
                              <h4 className="horario__task-box-title">
                                {activeCourse.subject}
                              </h4>
                            </div>
                            <p className="horario__task-box-detail">
                              {task.detail}
                            </p>
                          </div>
                        </div>
                      );
                    }
                    return (
                      <div
                        key={index}
                        className="horario__task-row"
                      >
                        <div
                          className={`horario__rest-dot horario__tomato-circle ${
                            isPast
                              ? "is-past"
                              : "is-locked"
                          }`}
                        >
                          <i
                            className="fa-solid fa-apple-whole horario__tomato-icon"
                            aria-hidden="true"
                          />
                          <i
                            className={`fa-solid ${
                              isPast
                                ? "fa-check"
                                : "fa-lock"
                            } horario__tomato-lock`}
                            aria-hidden="true"
                          />
                        </div>
                        <div
                          className={`horario__rest-box ${
                            isPast ? "is-past" : ""
                          } ${
                            isActive ? "is-active" : ""
                          }`}
                        >
                          Descanso ({task.duration} min)
                        </div>
                      </div>
                    );
                  })}
                  <div className="horario__task-actions">
                    <button
                      type="button"
                      className="horario__reset-pomodoros-btn"
                      disabled={
                        isRunning ||
                        (activeTaskIdx === 0 &&
                          activeCourse.pomodoros <= 1 &&
                          !completados[
                            progressKey(
                              selectedDay,
                              activeCourse.subject
                            )
                          ])
                      }
                      onClick={pedirReiniciarCurso}
                      title="Reiniciar pomodoros"
                      aria-label={`Reiniciar pomodoros de ${activeCourse.subject}`}
                    >
                      <i className="fas fa-rotate-left" />
                    </button>
                    <button
                      type="button"
                      className="horario__add-pomodoro-btn"
                      disabled={
                        activeTasks.length === 0 ||
                        activeTaskIdx < activeTasks.length
                      }
                      onClick={() =>
                        agregarPomodoroCurso(
                          selectedDay,
                          activeCourse.subject
                        )
                      }
                      aria-label={`Agregar otro pomodoro a ${activeCourse.subject}`}
                    >
                      <i className="fas fa-plus" />
                    </button>
                    <button
                      type="button"
                      className="horario__course-complete-btn"
                      disabled={
                        activeTasks.length === 0 ||
                        activeTaskIdx < activeTasks.length
                      }
                      onClick={() =>
                        pedirConfirmarCompletarCurso(
                          selectedDay,
                          activeCourse.subject
                        )
                      }
                      aria-label={`Marcar ${activeCourse.subject} como completado`}
                    >
                      <i className="fas fa-check" />
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        </section>
      </main>
      <audio
        ref={alarmRef}
        src="sonidos/loud-alarm-ringtones-annoying.mp3"
        preload="auto"
        onEnded={handleAlarmEnded}
      />
      {alarmActive && (
        <div
          className="horario__alarm-toast"
          role="alert"
        >
          <div className="horario__alarm-toast-icon">
            <i className="fa-solid fa-bell" />
          </div>
          <div className="horario__alarm-toast-content">
            <strong>¡Tiempo terminado!</strong>
            <span>La alarma está sonando</span>
          </div>
          <button
            type="button"
            className="horario__alarm-toast-btn"
            onClick={apagarAlarma}
          >
            <i className="fa-solid fa-volume-xmark" />
            Apagar alarma
          </button>
        </div>
      )}
      {preguntaAgregar && !alarmActive && (
        <PreguntaAgregarPomodoro
          subject={preguntaAgregar.subject}
          onResponder={responderAgregarPomodoro}
        />
      )}
      {mostrarConfirmacionCompletar &&
        pendingCompletarCurso && (
          <div
            className="horario__complete-confirm-toast"
            role="status"
          >
            <div className="horario__complete-confirm-toast-content">
              <div className="horario__complete-confirm-toast-info">
                <i className="fa-solid fa-circle-check" />
                <div>
                  <strong>
                    ¿Seguro que quieres completar{" "}
                    {pendingCompletarCurso.subject} con{" "}
                    {
                      pendingCompletarCurso.pomodorosCompletados
                    }{" "}
                    pomodoros?
                  </strong>
                </div>
              </div>
            </div>
          </div>
        )}
      {courseCompleteOpen && (
        <div className="horario__felicitacion-overlay">
          <div className="horario__felicitacion-confetti">
            <div className="horario__felicitacion-confetti-2" />
          </div>
          <div className="horario__felicitacion-content">
            <p className="horario__felicitacion-titulo">
              ¡Felicidades! completaste
            </p>
            <p className="horario__felicitacion-texto">
              {" "}
              <span className="horario__felicitacion-curso">
                {pendingCourseComplete?.subject}
              </span>{" "}
              con{" "}
              <span className="horario__felicitacion-pomodoros">
                {pendingCourseComplete?.pomodorosCompletados ||
                  0}{" "}
                pomodoros
              </span>
            </p>
          </div>
        </div>
      )}
      {confirmarReinicio && activeCourse && (
        <div
          className="horario__complete-confirm-toast horario__complete-confirm-toast--reset"
          role="status"
        >
          <div className="horario__complete-confirm-toast-content">
            <div className="horario__complete-confirm-toast-info">
              <i className="fa-solid fa-rotate-left" />
              <div>
                <strong>
                  ¿Reiniciar los pomodoros de{" "}
                  {activeCourse.subject}?
                </strong>
                <small>
                  Toca otra vez el botón para confirmar
                </small>
              </div>
            </div>
          </div>
        </div>
      )}
      <TemaModal
        open={temaModalOpen}
        subject={pendingCourseComplete?.subject}
        day={pendingCourseComplete?.day}
        onGuardar={guardarTema}
      />
      <SearchModal
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        onSelect={(item) => {
          setSearchOpen(false);
          navigate(
            `/?q=${encodeURIComponent(
              item.type === "curso"
                ? item.nombre
                : item.tema
            )}`
          );
        }}
      />
      <Modal
        open={eligiendoTemaIdx !== null}
        onClose={() => {
          setEligiendoTemaIdx(null);
          setTemaSeleccionadoTmp(null);
        }}
      >
        <div className="tema-selector">
          <div className="tema-selector__lista">
            {(
              manifest.cursos.find(
                (c) =>
                  normalizarTexto(c.nombre) ===
                  normalizarTexto(
                    eligiendoTemaIdx !== null
                      ? courses[eligiendoTemaIdx]?.subject
                      : ""
                  )
              )?.temas || []
            ).map((t) => (
              <button
                key={t.tema}
                type="button"
                onClick={() =>
                  marcarTemaTmp(t.tema)
                }
                className={`tema-selector__boton ${
                  temaSeleccionadoTmp === t.tema
                    ? "is-selected"
                    : ""
                }`}
              >
                {t.tema}
              </button>
            ))}
          </div>
          <div className="tema-selector__confirm-row">
            <button
              type="button"
              onClick={() => {
                setEligiendoTemaIdx(null);
                setTemaSeleccionadoTmp(null);
              }}
              className="tema-selector__confirm-btn is-cancelar"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={aceptarTemaDeCurso}
              disabled={!temaSeleccionadoTmp}
              className="tema-selector__confirm-btn is-aceptar"
            >
              Confirmar
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}