import { filtrarLiteral, agregarSemanticos } from "../../lib/buscarNombres";
import {
  useState,
  useRef,
  useEffect,
  useMemo,
  forwardRef,
  useImperativeHandle,
} from "react";
import {
  puntajeDeTexto,
  buscarCoincidencia,
  buscarTypo,
  extraerFragmento,
} from "../../lib/buscador";
import {
  embeberTextos,
  embeberTexto,
  similitudCoseno,
} from "../../lib/semantico";
import { CampoBusqueda, OpcionLista } from "../../components/Buscador";
import { useArrowKeyList } from "../../hooks/useArrowKeyList";
import useEntradaChat from "../../hooks/useEntradaChat";
import GlossaryText from "./Glossarytext";
import {
  URL_CHATGPT,
  construirPromptConsulta,
} from "../../lib/chatgpt";
const MIN_LARGO_QUERY_TEXTO = 2;
// Detecta si el texto pide examen, ejercicios o ambos.
function tipoPedidoExamen(texto) {
  const t = String(texto || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
  const pideExamen = /examen/.test(t);
  const pideEjercicio = /ejercicio/.test(t);
  if (pideExamen && pideEjercicio) return "ambos";
  if (pideExamen) return "examen";
  if (pideEjercicio) return "ejercicio";
  return null;
}
// Si el texto empieza así, termina en "que es" o lleva "?", es una duda.
// Van sin tildes porque el texto se compara sin ellas.
const PALABRAS_DUDA = [
  "que", "como", "por que", "para que", "cual", "cuales", "cuando",
  "cuanto", "cuanta", "cuantos", "cuantas", "donde", "quien", "quienes",
  "explica", "explicame", "ayudame", "no entiendo", "resuelve",
  "diferencia entre",
];
function esDuda(texto) {
  const t = String(texto || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/¿/g, "")
    .trim();
  return (
    t.includes("?") ||
    / (que es|que son|como es|como se hace)$/.test(t) ||
    PALABRAS_DUDA.some((p) => t === p || t.startsWith(`${p} `))
  );
}
// En la teoría se busca solo el tema, sin las palabras de la pregunta.
const RELLENO =
  /^¿?\s*(qu[eé] (es|son)|c[oó]mo (es|se hace)|expl[ií]came)\s+((el|la|los|las|un|una)\s+)?|\s+(qu[eé] (es|son)|c[oó]mo (es|se hace))\s*\??$|\?/gi;
function sinRelleno(texto) {
  return texto.replace(RELLENO, "").trim() || texto.trim();
}
const MIN_LARGO_QUERY_SEMANTICO = 4;
const UMBRAL_SIMILITUD = 0.60;
/* ============================================================
   RESALTAR COINCIDENCIA
   ============================================================ */
function contieneFormula(texto) {
  return (
    /\$\$[\s\S]*?\$\$/.test(texto) ||
    /\$[^$\n]+?\$/.test(texto) ||
    /\\\([\s\S]*?\\\)/.test(texto) ||
    /\\\[[\s\S]*?\\\]/.test(texto)
  );
}
export function ResaltarCoincidencia({
  texto,
  query,
  match,
  glosario,
  interactivo = true,
}) {
  const textoOriginal = String(texto ?? "");
  if (
    !query?.trim() ||
    !match ||
    typeof match.indice !== "number" ||
    typeof match.largo !== "number" ||
    match.indice < 0 ||
    match.largo <= 0
  ) {
    return (
      <GlossaryText
        text={textoOriginal}
        glosario={glosario}
        interactivo={interactivo}
      />
    );
  }
  const { indice, largo } = match;
  const final = indice + largo;
  if (final > textoOriginal.length) {
    return (
      <GlossaryText
        text={textoOriginal}
        glosario={glosario}
        interactivo={interactivo}
      />
    );
  }
  // No dividir una fórmula LaTeX: hacerlo podría romper sus delimitadores.
  const formulas = [
    /\$\$[\s\S]*?\$\$/g,
    /\$[^$\n]+?\$/g,
    /\\\([\s\S]*?\\\)/g,
    /\\\[[\s\S]*?\\\]/g,
  ];
  const coincideDentroDeFormula = formulas.some((regex) => {
    let formula;
    while ((formula = regex.exec(textoOriginal)) !== null) {
      const inicioFormula = formula.index;
      const finalFormula = inicioFormula + formula[0].length;
      if (indice < finalFormula && final > inicioFormula) {
        return true;
      }
    }
    return false;
  });
  if (coincideDentroDeFormula) {
    return (
      <GlossaryText
        text={textoOriginal}
        glosario={glosario}
        interactivo={interactivo}
      />
    );
  }
  const antes = textoOriginal.slice(0, indice);
  const coincidencia = textoOriginal.slice(indice, final);
  const despues = textoOriginal.slice(final);
  return (
    <>
      {antes && (
        <GlossaryText
          text={antes}
          glosario={glosario}
        interactivo={interactivo}
        />
      )}
      <span className="search-match">
        <GlossaryText
          text={coincidencia}
          glosario={glosario}
        interactivo={interactivo}
        />
      </span>
      {despues && (
        <GlossaryText
          text={despues}
          glosario={glosario}
        interactivo={interactivo}
        />
      )}
    </>
  );
}
/* ============================================================
   THEORY SEARCH BAR
   ============================================================ */
const TheorySearchBar = forwardRef(function TheorySearchBar(
  {
    flatPuntos: flatPuntosBase = [],
    onSelect,
    placeholder = "Buscar título, texto o explicación...",
    modoChat = false,
    encabezado = null,
    ayudaInicial = false,
    animarEntrada = false,
    onPedirExamen,
    glosario = {},
    temasDelCurso = null,
    temaActual = "",
    onCargarTema = null,
    onVolverDisponible = null,
    // { curso, tema }: activa «Consultar con ChatGPT» en modo chat.
    consulta = null,
  },
  ref
) {
  const [modoElegirTema, setModoElegirTema] = useState(false);
  // Opción marcada a mano en el menú; vale solo para el texto con que se marcó.
  const [eleccion, setEleccion] = useState(null);
  const [temaTemporal, setTemaTemporal] = useState(null);
  const [temasEncontrados, setTemasEncontrados] = useState([]);
  const [cargandoTema, setCargandoTema] = useState(false);
  const flatPuntos = temaTemporal ? temaTemporal.puntos : flatPuntosBase;
  const [query, setQuery] = useState("");
  const [buscadorFocus, setBuscadorFocus] = useState(false);
  const [buscandoSemantico, setBuscandoSemantico] = useState(false);
  const cacheEmbeddingsRef = useRef({
    flatPuntos: null,
    promesa: null,
  });
  const idPeticionRef = useRef(0);
  const inputRef = useRef(null);
  // Entrada en secuencia del chat (escribiendo… -> burbuja -> botones).
  const mensajesRef = useRef(null);
  // Pantalla inicial del chat: "inicio" (menú) o "secciones" (lista completa).
  const [vista, setVista] = useState("inicio");
  const [verTodasSecciones, setVerTodasSecciones] = useState(false);
  // Sin "otros temas" (buscador del mapa) no hay menú: va directo a las secciones.
  const hayMenu = !!(temasDelCurso && temasDelCurso.length > 0);
  const vistaActual = hayMenu ? vista : "secciones";
  const entrada = useEntradaChat("chat", animarEntrada);
  useEffect(() => {
    if (!animarEntrada) return undefined;
    const bajar = () => {
      const el = mensajesRef.current;
      if (el) el.scrollTop = el.scrollHeight;
    };
    bajar();
    const id = setTimeout(bajar, 700);
    return () => clearTimeout(id);
  }, [animarEntrada]);
  useEffect(() => {
    if (!modoChat) return undefined;
    const t = setTimeout(() => inputRef.current?.focus(), 50);
    return () => clearTimeout(t);
  }, [modoChat]);
  const [queryBuscada, setQueryBuscada] = useState("");
  const [rondaBusqueda, setRondaBusqueda] = useState(0);
  const [resultadoSemantico, setResultadoSemantico] = useState(null);
  const [busquedaLista, setBusquedaLista] = useState(false);
  const [tituloSeleccionado, setTituloSeleccionado] = useState(null);
  const hayQuery = queryBuscada.trim() !== "";
  const terminoBuscado = tituloSeleccionado
    ? queryBuscada
    : sinRelleno(queryBuscada);
  /* ============================================================
     BÚSQUEDA TEXTUAL
     ============================================================ */
  const candidatosTexto = useMemo(() => {
    const queryLimpia = terminoBuscado.trim();
    if (
      !hayQuery ||
      queryLimpia.length < MIN_LARGO_QUERY_TEXTO
    ) {
      return [];
    }
    if (tituloSeleccionado) {
      return flatPuntos
        .filter(
          (punto) =>
            punto.seccionTitulo === tituloSeleccionado
        )
        .map((punto) => ({
          punto,
          textScore: 1,
          scoreTitulo: 1,
          scoreTexto: 0,
          scoreExplicacion: 0,
          matchTitulo: buscarCoincidencia(
            punto.seccionTitulo || "",
            tituloSeleccionado
          ),
          matchTexto: null,
          matchExplicacion: null,
          tieneCoincidenciaReal: true,
          soloExplicacion: false,
        }));
    }
    return flatPuntos
      .map((punto) => {
        const scoreTitulo = puntajeDeTexto(
          punto.seccionTitulo || "",
          terminoBuscado
        );
        const scoreTexto = puntajeDeTexto(
          punto.texto || "",
          terminoBuscado
        );
        const scoreExplicacion = puntajeDeTexto(
          punto.explicacion || "",
          terminoBuscado
        );
        const textScore = Math.max(
          scoreTitulo,
          scoreTexto,
          scoreExplicacion
        );
        const matchTitulo =
          buscarCoincidencia(punto.seccionTitulo || "", queryLimpia) ||
          buscarTypo(punto.seccionTitulo || "", queryLimpia);
        const matchTexto =
          buscarCoincidencia(punto.texto || "", queryLimpia) ||
          buscarTypo(punto.texto || "", queryLimpia);
        const matchExplicacion =
          buscarCoincidencia(punto.explicacion || "", queryLimpia) ||
          buscarTypo(punto.explicacion || "", queryLimpia);
        const tieneCoincidenciaReal =
          !!matchTitulo ||
          !!matchTexto ||
          !!matchExplicacion;
        const soloExplicacion =
          !!matchExplicacion &&
          !matchTitulo &&
          !matchTexto;
        return {
          punto,
          textScore,
          scoreTitulo,
          scoreTexto,
          scoreExplicacion,
          matchTitulo,
          matchTexto,
          matchExplicacion,
          tieneCoincidenciaReal,
          soloExplicacion,
        };
      })
      .filter(({ tieneCoincidenciaReal }) => tieneCoincidenciaReal);
  }, [
    flatPuntos,
    queryBuscada,
    terminoBuscado,
    hayQuery,
    tituloSeleccionado,
  ]);
  /* ============================================================
     RESULTADOS VISIBLES
     ============================================================ */
  const resultados = useMemo(() => {
    const queryLimpia = queryBuscada.trim();
    if (
      !hayQuery ||
      queryLimpia.length < MIN_LARGO_QUERY_TEXTO
    ) {
      return [];
    }
    return candidatosTexto
      .map(
        ({
          punto,
          textScore,
          soloExplicacion,
          matchTitulo,
          matchTexto,
          matchExplicacion,
        }) => ({
          punto,
          finalScore: textScore,
          soloExplicacion,
          esSemantico: false,
          matchTitulo,
          matchTexto,
          matchExplicacion,
        })
      )
      .sort((a, b) => b.finalScore - a.finalScore)
      .slice(0, 8);
  }, [candidatosTexto, queryBuscada, hayQuery]);
  /* ============================================================
     BÚSQUEDA SEMÁNTICA
     ============================================================ */
  async function buscarSemantico(queryLimpia) {
    if (queryLimpia.length < MIN_LARGO_QUERY_SEMANTICO) {
      return null;
    }
    const miPeticion = ++idPeticionRef.current;
    setBuscandoSemantico(true);
    try {
      if (
        cacheEmbeddingsRef.current.flatPuntos !== flatPuntos
      ) {
        cacheEmbeddingsRef.current = {
          flatPuntos,
          promesa: embeberTextos(
            flatPuntos.map(
              (punto) =>
                `${punto.texto || ""} ${
                  punto.explicacion || ""
                }`.trim()
            )
          ),
        };
      }
      const [vectoresPuntos, vectorQuery] = await Promise.all([
        cacheEmbeddingsRef.current.promesa,
        embeberTexto(queryLimpia),
      ]);
      if (miPeticion !== idPeticionRef.current) {
        return null;
      }
      let mejorPunto = null;
      let mejorSimilitud = -Infinity;
      flatPuntos.forEach((punto, i) => {
        const vector = vectoresPuntos[i];
        if (!vector || !vectorQuery) {
          return;
        }
        const similitud = similitudCoseno(
          vectorQuery,
          vector
        );
        if (
          similitud >= UMBRAL_SIMILITUD &&
          similitud > mejorSimilitud
        ) {
          mejorSimilitud = similitud;
          mejorPunto = punto;
        }
      });
      if (!mejorPunto) {
        return null;
      }
      return {
        punto: mejorPunto,
        finalScore: mejorSimilitud * 700,
        soloExplicacion: false,
        esSemantico: true,
        similitud: mejorSimilitud,
      };
    } catch {
      return null;
    } finally {
      if (miPeticion === idPeticionRef.current) {
        setBuscandoSemantico(false);
      }
    }
  }
  /* ============================================================
     ELEGIR RESULTADO
     ============================================================ */
  function elegir(resultado) {
    const { punto } = resultado;
    const queryLimpia = terminoBuscado.trim();
    const matchTexto =
      buscarCoincidencia(punto.texto || "", queryLimpia) ||
      buscarTypo(punto.texto || "", queryLimpia);
    const matchExplicacion =
      buscarCoincidencia(punto.explicacion || "", queryLimpia) ||
      buscarTypo(punto.explicacion || "", queryLimpia);
    let campo = null;
    let matchText = null;
    if (matchTexto) {
      campo = "texto";
      matchText = punto.texto.slice(
        matchTexto.indice,
        matchTexto.indice + matchTexto.largo
      );
    } else if (matchExplicacion) {
      campo = "explicacion";
      matchText = punto.explicacion.slice(
        matchExplicacion.indice,
        matchExplicacion.indice + matchExplicacion.largo
      );
    } else {
      campo = punto.explicacion ? "explicacion" : "texto";
    }
    onSelect({
      puntoId: punto.id,
      campo,
      matchText,
      temaTemporal,
    });
    setQuery("");
    setQueryBuscada("");
    setResultadoSemantico(null);
    setBuscadorFocus(false);
    setTituloSeleccionado(null);
  }
  /* ============================================================
     OTROS TEMAS DEL CURSO (solo modo chat)
     ============================================================ */
  useEffect(() => {
    if (!modoElegirTema) return undefined;
    const q = query.trim();
    const lista = temasDelCurso || [];
    if (!q) {
      setTemasEncontrados([]);
      return undefined;
    }
    const literales = filtrarLiteral(lista, q, (t) => t.tema);
    setTemasEncontrados(literales);
    let vigente = true;
    agregarSemanticos(lista, q, (t) => t.tema, literales).then((res) => {
      if (vigente) setTemasEncontrados(res);
    });
    return () => {
      vigente = false;
    };
  }, [query, modoElegirTema, temasDelCurso]);
  async function elegirTemaDelCurso(item) {
    if (!onCargarTema || cargandoTema) return;
    setCargandoTema(true);
    try {
      const puntos = await onCargarTema(item);
      setTemaTemporal({ ...item, puntos });
      setVista("inicio");
      setModoElegirTema(false);
      setTemasEncontrados([]);
      setTituloSeleccionado(null);
      setQuery("");
      setQueryBuscada("");
      setResultadoSemantico(null);
      setBusquedaLista(false);
    } catch {
      setQuery("");
    } finally {
      setCargandoTema(false);
    }
  }
  function volverTemaOriginal() {
    setTemaTemporal(null);
    setVista("inicio");
    setTituloSeleccionado(null);
    setQuery("");
    setQueryBuscada("");
    setResultadoSemantico(null);
    setBusquedaLista(false);
  }
  /* ============================================================
     SELECCIONAR TÍTULO DEL CHAT
     ============================================================ */
  function seleccionarTitulo(titulo) {
    setVista("inicio");
    setTituloSeleccionado(titulo);
    setQuery("");
    setResultadoSemantico(null);
    setBuscandoSemantico(false);
    setBusquedaLista(false);
    setQueryBuscada(titulo);
    setRondaBusqueda((r) => r + 1);
    setBuscadorFocus(true);
  }
  /* ============================================================
     ENTER
     ============================================================ */
  function ejecutarBusqueda(texto) {
    const queryLimpia = (
      typeof texto === "string" ? texto : query
    ).trim();
    if (queryLimpia.length < MIN_LARGO_QUERY_TEXTO) {
      return;
    }
    // Pedir examen o ejercicios abre ChatGPT con la teoría del tema.
    if (modoChat && onPedirExamen) {
      const tipo = tipoPedidoExamen(queryLimpia);
      if (tipo) {
        setQuery("");
        onPedirExamen(tipo);
        return;
      }
    }
    setTituloSeleccionado(null);
    setQuery(modoChat ? "" : queryLimpia);
    setResultadoSemantico(null);
    setBusquedaLista(false);
    setQueryBuscada(queryLimpia);
    setRondaBusqueda((r) => r + 1);
    setBuscadorFocus(true);
  }
  function buscarConEnter() {
    const queryLimpia = query.trim();
    if (modoElegirTema) {
      if (temasEncontrados.length > 0) {
        elegirTemaDelCurso(temasEncontrados[0]);
      }
      return;
    }
    if (modoChat && queryLimpia === "") {
      if (
        resultadosVisibles.length > 0 &&
        focusedIdx >= 0
      ) {
        elegir(resultadosVisibles[focusedIdx]);
      }
      return;
    }
    if (queryLimpia.length < MIN_LARGO_QUERY_TEXTO) {
      return;
    }
    if (
      !modoChat &&
      queryLimpia === queryBuscada &&
      resultadosVisibles.length > 0
    ) {
      elegir(
        resultadosVisibles[
          focusedIdx >= 0 ? focusedIdx : 0
        ]
      );
      return;
    }
    ejecutarBusqueda();
  }
  useImperativeHandle(ref, () => ({
    buscar: () => ejecutarBusqueda(),
  }));
  /* ============================================================
     SEMÁNTICO COMO RESPALDO
     ============================================================ */
  useEffect(() => {
    if (rondaBusqueda === 0 || !queryBuscada) {
      return undefined;
    }
    if (tituloSeleccionado) {
      setBusquedaLista(true);
      setBuscandoSemantico(false);
      return undefined;
    }
    if (resultados.length > 0) {
      setBusquedaLista(true);
      return undefined;
    }
    if (
      terminoBuscado.length < MIN_LARGO_QUERY_SEMANTICO
    ) {
      setBusquedaLista(true);
      return undefined;
    }
    let cancelado = false;
    buscarSemantico(terminoBuscado).then((r) => {
      if (cancelado) return;
      setResultadoSemantico(r);
      setBusquedaLista(true);
    });
    return () => {
      cancelado = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rondaBusqueda, tituloSeleccionado]);
  const resultadosVisibles =
    resultados.length > 0
      ? resultados
      : resultadoSemantico
        ? [resultadoSemantico]
        : [];
  /* ============================================================
     NAVEGACIÓN CON FLECHAS
     ============================================================ */
  const { focusedIdx, handleKeyDown } = useArrowKeyList(
    resultadosVisibles,
    (resultado) => elegir(resultado)
  );
  /* ============================================================
     TECLADO DEL INPUT
     ============================================================ */
  function onKeyDownInput(e) {
    if (e.key === "Escape") {
      e.currentTarget.blur();
      setBuscadorFocus(false);
      return;
    }
    if (mostrarMenu && (e.key === "ArrowUp" || e.key === "ArrowDown")) {
      e.preventDefault();
      if (!pideExamen) {
        setEleccion({
          texto: query,
          opcion: opcion === "chatgpt" ? "teoria" : "chatgpt",
        });
      }
      return;
    }
    if (e.key === "Enter") {
      e.preventDefault();
      enviar();
      return;
    }
    handleKeyDown(e);
  }
  /* ============================================================
     SUGERENCIAS DE TÍTULOS — SOLO MODO CHAT
     ============================================================ */
  const sugerenciasTitulos = useMemo(() => {
    const vistos = [];
    for (const p of flatPuntos) {
      if (
        p.seccionTitulo &&
        !vistos.includes(p.seccionTitulo)
      ) {
        vistos.push(p.seccionTitulo);
      }
    }
    return vistos;
  }, [flatPuntos]);
  /* ============================================================
     MOSTRAR RESULTADOS
     ============================================================ */
  const hayResultadosPendientes =
    resultadosVisibles.length > 0 ||
    buscandoSemantico ||
    busquedaLista;
  const mostrarDropdown =
    buscadorFocus &&
    hayQuery &&
    query.trim() === queryBuscada &&
    hayResultadosPendientes;
  const mostrarMensajesChat =
    hayQuery && hayResultadosPendientes;
  /* ============================================================
     BOTÓN VOLVER (lo dibuja quien contiene el chat, en su cabecera)
     ============================================================ */
  function limpiarBusqueda() {
    setTituloSeleccionado(null);
    setQuery("");
    setQueryBuscada("");
    setResultadoSemantico(null);
    setBusquedaLista(false);
  }
  const volverAtrasRef = useRef(null);
  volverAtrasRef.current = !modoChat
    ? null
    : modoElegirTema
      ? () => {
          setModoElegirTema(false);
          setQuery("");
        }
      : mostrarMensajesChat
        ? limpiarBusqueda
        : vistaActual === "secciones" && hayMenu
          ? () => setVista("inicio")
          : temaTemporal
            ? volverTemaOriginal
            : null;
  const hayVolver = !!volverAtrasRef.current;
  const onVolverDisponibleRef = useRef(onVolverDisponible);
  onVolverDisponibleRef.current = onVolverDisponible;
  useEffect(() => {
    const avisar = onVolverDisponibleRef.current;
    if (!avisar) return undefined;
    avisar(hayVolver ? () => volverAtrasRef.current?.() : null);
    return () => avisar(null);
  }, [hayVolver]);
  /* ============================================================
     CONSULTAR CON CHATGPT (solo modo chat)
     ============================================================ */
  // Lo que está escrito o, si el campo está vacío, lo último buscado.
  // Tocar una sección no cuenta como pregunta.
  const pregunta =
    query.trim() || (tituloSeleccionado ? "" : queryBuscada.trim());

  // Abre ChatGPT con la pregunta ya puesta: no hay que copiar ni pegar.
  function consultarChatGpt() {
    if (!consulta || !pregunta) return;
    const prompt = construirPromptConsulta({
      curso: consulta.curso,
      tema: temaTemporal?.tema || consulta.tema,
      pregunta,
    });
    window.open(
      `${URL_CHATGPT}?q=${encodeURIComponent(prompt)}`,
      "_blank",
      "noopener,noreferrer"
    );
  }

  // Menú sobre el campo: muestra qué hará Enter antes de presionarlo.
  const pideExamen =
    modoChat && !!onPedirExamen && !!tipoPedidoExamen(query);
  const mostrarMenu =
    modoChat &&
    !modoElegirTema &&
    (!!consulta || pideExamen) &&
    query.trim().length >= MIN_LARGO_QUERY_TEXTO;
  const opcion = pideExamen
    ? "chatgpt"
    : eleccion?.texto === query
      ? eleccion.opcion
      : esDuda(query)
        ? "chatgpt"
        : "teoria";
  const vaAChatGpt = mostrarMenu && opcion === "chatgpt";

  function enviar(elegida = opcion) {
    // Los pedidos de examen ya abren ChatGPT desde buscarConEnter.
    if (mostrarMenu && !pideExamen && elegida === "chatgpt") {
      consultarChatGpt();
      return;
    }
    buscarConEnter();
  }

  function renderOpcion(valor, icono, texto) {
    const activa = opcion === valor;
    return (
      <button
        type="button"
        className={`chat-menu__opcion ${activa ? "is-activa" : ""}`}
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => enviar(valor)}
      >
        <i className={`fa-solid ${icono}`} aria-hidden="true" />
        <span>{texto}</span>
        {activa && <kbd>Enter</kbd>}
      </button>
    );
  }

  /* ============================================================
     ITEMS — TEXTO Y EXPLICACIÓN COMPLETOS
     ============================================================ */
  function renderItems() {
    return resultadosVisibles.map((r, idx) => {
      const {
        punto,
        matchTitulo,
        matchTexto,
        matchExplicacion,
      } = r;
      // Prioridad: si la palabra está en título y texto, se oculta el
      // título y se muestra el texto. Si además está en la explicación,
      // se muestra el texto y, debajo, solo un fragmento de la explicación
      // alrededor de la palabra.
      const hayTexto = !!matchTexto;
      const esTriple =
        !!matchTitulo && hayTexto && !!matchExplicacion;
      const mostrarTitulo = !!matchTitulo && !hayTexto;
      const mostrarTexto = !!punto.texto;
      const mostrarExplicacion =
        !!punto.explicacion &&
        (esTriple || !!matchExplicacion || !punto.texto);
      const textoExplicacion = esTriple
        ? extraerFragmento(punto.explicacion, matchExplicacion.indice)
        : punto.explicacion;
      const matchExplicacionMostrado = esTriple
        ? buscarCoincidencia(textoExplicacion, terminoBuscado) ||
          buscarTypo(textoExplicacion, terminoBuscado)
        : matchExplicacion;
      return (
        <button
          key={punto.id}
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => elegir(r)}
          className={`theory-search__item ${
            idx === focusedIdx ? "is-focused" : ""
          }`}
        >
          {mostrarTitulo && (
            <span className="theory-search__item-seccion">
              <strong>
                <ResaltarCoincidencia
                  texto={punto.seccionTitulo}
                  query={terminoBuscado}
                  match={matchTitulo}
                  glosario={glosario}
                  interactivo={false}
                />
              </strong>
            </span>
          )}
          {mostrarTexto && (
            <span className="theory-search__item-seccion">
              <ResaltarCoincidencia
                texto={punto.texto}
                query={r.esSemantico ? "" : terminoBuscado}
                match={r.esSemantico ? null : matchTexto}
                glosario={glosario}
                  interactivo={false}
              />
            </span>
          )}
          {mostrarExplicacion && (
            <span className="theory-search__item-texto">
              <ResaltarCoincidencia
                texto={textoExplicacion}
                query={r.esSemantico ? "" : terminoBuscado}
                match={
                  r.esSemantico ? null : matchExplicacionMostrado
                }
                glosario={glosario}
                  interactivo={false}
              />
            </span>
          )}
        </button>
      );
    });
  }
  function renderElegirTema() {
    const q = query.trim();
    const nombreCurso = temasDelCurso?.[0]?.curso;
    return (
      <>
        {nombreCurso && (
          <p className="teoria-chat__hint">
            Busca otros temas del curso {nombreCurso}
          </p>
        )}
        {q !== "" && temasEncontrados.length > 0 && (
          <div className="buscador-lista">
            {temasEncontrados.map((t) => (
              <OpcionLista
                key={t.archivo}
                numero={
                  temasDelCurso.findIndex((x) => x.archivo === t.archivo) + 1
                }
                onClick={() => elegirTemaDelCurso(t)}
              >
                {t.tema}
              </OpcionLista>
            ))}
          </div>
        )}
        {q !== "" && temasEncontrados.length === 0 && (
          <div className="theory-search__burbuja">
            No hay este tema. Intenta con otro tema.
          </div>
        )}
        {cargandoTema && (
          <div className="theory-search__burbuja">Cargando tema...</div>
        )}
        <button
          type="button"
          className="theory-search__sugerencia theory-search__sugerencia--secundaria"
          onClick={() => {
            setModoElegirTema(false);
            setQuery("");
          }}
        >
          Cancelar
        </button>
      </>
    );
  }
  const inputEl = (
    <CampoBusqueda
      ref={inputRef}
      autoFocus={modoChat}
      autoComplete="off"
      aria-label="Buscar"
      onLimpiar={() => setQuery("")}
      name="buscar-teoria"
      value={query}
      onChange={(e) => setQuery(e.target.value)}
      onFocus={() => setBuscadorFocus(true)}
      onBlur={() =>
        setTimeout(() => setBuscadorFocus(false), 150)
      }
      onKeyDown={onKeyDownInput}
      placeholder={
        modoElegirTema
          ? "Escribe el nombre de un tema de este curso"
          : modoChat && consulta
            ? "Tema o duda"
            : placeholder
      }
    />
  );
  /* ============================================================
     RENDER — MODO CHAT
     ============================================================ */
  if (modoChat) {
    return (
      <div className="theory-search theory-search--chat">
        <div className="theory-search__mensajes" ref={mensajesRef}>
          {encabezado}
          {modoElegirTema ? (
            renderElegirTema()
          ) : mostrarMensajesChat ? (
            <>
              <div className="theory-search__burbuja theory-search__burbuja--usuario">
                {queryBuscada}
              </div>
              {consulta && !tituloSeleccionado && (
                <button
                  type="button"
                  className="chat-consultar"
                  onClick={consultarChatGpt}
                >
                  Preguntar esto a ChatGPT
                  <i
                    className="fa-solid fa-arrow-up-right-from-square"
                    aria-hidden="true"
                  />
                </button>
              )}
              {resultadosVisibles.length > 0 ? (
                renderItems()
              ) : busquedaLista && !buscandoSemantico ? (
                <div className="theory-search__burbuja">
                  No hay coincidencias. Intenta con otro tema.
                </div>
              ) : null}
              {buscandoSemantico && (
                <div className="theory-search__burbuja">
                  Buscando la coincidencia más parecida...
                </div>
              )}
            </>
          ) : (
            <>
              {ayudaInicial &&
                vistaActual === "inicio" &&
                (entrada.escribiendo ? (
                  <div className="chat-escribiendo" aria-hidden="true">
                    <span />
                    <span />
                    <span />
                  </div>
                ) : (
                  <div
                    className={`theory-search__burbuja ${
                      entrada.entrando ? "theory-search__burbuja--entra" : ""
                    }`}
                  >
                    Escribe un concepto de la teoría, o busca por sección
                    {temasDelCurso && temasDelCurso.length > 0
                      ? " u otro tema"
                      : ""}
                    .{consulta && " Si escribes una duda, puedes preguntarle a ChatGPT."}
                  </div>
                ))}
              {temaTemporal && (
                <>
                  <p className="teoria-chat__hint">
                    Buscando en: {temaTemporal.tema}
                  </p>
                  <div className="theory-search__sugerencias">
                    <button
                      type="button"
                      className="theory-search__sugerencia"
                      onClick={volverTemaOriginal}
                    >
                      Volver a {temaActual}
                    </button>
                  </div>
                </>
              )}
              {vistaActual === "secciones" && sugerenciasTitulos.length > 0 ? (
                <>
                  {!encabezado && (
                    <div className="theory-search__burbuja">
                      Toca una sección o escribe un concepto relacionado.
                    </div>
                  )}
                  <div
                    className={`chat-grupo ${
                      entrada.entrando
                        ? "theory-search__sugerencias--entrada"
                        : ""
                    }`}
                  >
                    <div className="theory-search__sugerencias">
                      {(verTodasSecciones
                        ? sugerenciasTitulos
                        : sugerenciasTitulos.slice(0, 3)
                      ).map((titulo, i) => (
                        <button
                          key={titulo}
                          type="button"
                          className="theory-search__sugerencia chat-ficha"
                          style={{ "--i": Math.min(i, 8) }}
                          onClick={() => seleccionarTitulo(titulo)}
                        >
                          <i
                            className="fa-solid fa-bookmark chat-ficha__icono"
                            aria-hidden="true"
                          />
                          <span>{titulo}</span>
                        </button>
                      ))}
                      {!verTodasSecciones &&
                        sugerenciasTitulos.length > 3 && (
                          <button
                            type="button"
                            className="theory-search__sugerencia chat-ficha chat-ficha--mas"
                            style={{ "--i": 3 }}
                            onClick={() => setVerTodasSecciones(true)}
                          >
                            <i
                              className="fa-solid fa-chevron-down chat-ficha__icono"
                              aria-hidden="true"
                            />
                            <span>
                              Ver todas ({sugerenciasTitulos.length})
                            </span>
                          </button>
                        )}
                    </div>
                  </div>
                </>
              ) : (
                (sugerenciasTitulos.length > 0 ||
                  (temasDelCurso && temasDelCurso.length > 0)) && (
                  <div
                    className={`chat-grupo ${
                      entrada.entrando
                        ? "theory-search__sugerencias--entrada"
                        : ""
                    }`}
                  >
                    <div className="theory-search__sugerencias">
                      {sugerenciasTitulos.length > 0 && (
                        <button
                          type="button"
                          className="theory-search__sugerencia chat-ficha"
                          style={{ "--i": 0 }}
                          onClick={() => {
                            setVerTodasSecciones(false);
                            setVista("secciones");
                          }}
                        >
                          <i
                            className="fa-solid fa-bookmark chat-ficha__icono"
                            aria-hidden="true"
                          />
                          <span>
                            Secciones de este tema ({sugerenciasTitulos.length})
                          </span>
                        </button>
                      )}
                      {temasDelCurso && temasDelCurso.length > 0 && (
                        <button
                          type="button"
                          className="theory-search__sugerencia chat-ficha chat-ficha--mas"
                          style={{ "--i": 1 }}
                          onClick={() => {
                            setModoElegirTema(true);
                            setQuery("");
                          }}
                        >
                          <i
                            className="fa-solid fa-book-open chat-ficha__icono"
                            aria-hidden="true"
                          />
                          <span>Buscar en otro tema del curso</span>
                        </button>
                      )}
                    </div>
                  </div>
                )
              )}
              {/* Bloque anterior (títulos y "Otros temas" en una sola fila de botones):
              {sugerenciasTitulos.length > 0 && (
                <div
                  className={`theory-search__sugerencias ${
                    entrada.entrando
                      ? "theory-search__sugerencias--entrada"
                      : ""
                  }`}
                >
                  {sugerenciasTitulos.slice(0, 3).map((titulo, i) => (
                    <button
                      key={titulo}
                      type="button"
                      className="theory-search__sugerencia"
                      style={{ "--i": i }}
                      onClick={() => seleccionarTitulo(titulo)}
                    >
                      {titulo}
                    </button>
                  ))}
                  {temasDelCurso && temasDelCurso.length > 0 && (
                    <button
                      type="button"
                      className="theory-search__sugerencia theory-search__sugerencia--secundaria"
                      style={{ "--i": 3 }}
                      onClick={() => {
                        setModoElegirTema(true);
                        setQuery("");
                      }}
                    >
                      Otros temas
                    </button>
                  )}
                </div>
              )}
              */}
            </>
          )}
        </div>
        <div className="theory-search__pie">
          <div className="chat-redactor">
            {mostrarMenu && (
              <div className="chat-menu">
                {!pideExamen &&
                  renderOpcion(
                    "teoria",
                    "fa-magnifying-glass",
                    "Buscar en la teoría"
                  )}
                {renderOpcion(
                  "chatgpt",
                  "fa-arrow-up-right-from-square",
                  pideExamen ? "Crear en ChatGPT" : "Preguntar a ChatGPT"
                )}
              </div>
            )}
            {inputEl}
            <button
              type="button"
              className="theory-search__enviar"
              onClick={() => enviar()}
              aria-label={vaAChatGpt ? "Preguntar a ChatGPT" : "Buscar"}
              title={vaAChatGpt ? "Preguntar a ChatGPT" : "Buscar"}
            >
              <i
                className={`fa-solid ${
                  vaAChatGpt
                    ? "fa-arrow-up-right-from-square"
                    : "fa-magnifying-glass"
                }`}
                aria-hidden="true"
              />
            </button>
          </div>
        </div>
      </div>
    );
  }
  /* ============================================================
     RENDER — MODO NORMAL (MAPA DE TEMAS)
     ============================================================ */
  return (
    <div className="theory-search">
      <div className="theory-search__wrap">
        {inputEl}
        {mostrarDropdown && (
          <div className="theory-search__dropdown buscador-panel">
            {resultadosVisibles.length > 0 ? (
              renderItems()
            ) : busquedaLista && !buscandoSemantico ? (
              <p className="theory-search__empty">
                No hay coincidencias
              </p>
            ) : null}
            {buscandoSemantico && (
              <div className="theory-search__semantic-loading">
                Buscando la coincidencia más parecida...
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
});
export default TheorySearchBar;