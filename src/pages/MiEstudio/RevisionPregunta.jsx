/* ============================================================
   RevisionPregunta.jsx
   ------------------------------------------------------------
   Una pregunta en la pantalla de resultados del examen de tema.
   Solo presenta: el estado y los puntos llegan ya calculados.
   ============================================================ */
import LatexText from "../../components/LatexText";
import ImagenPregunta from "../../components/ImagenPregunta";

const LETRAS = ["A", "B", "C", "D", "E"];
const letraDe = (i) => LETRAS[i] || String.fromCharCode(65 + i);

const ESTADOS = {
  correcta: { texto: "Correcta", icono: "fa-check" },
  incorrecta: { texto: "Incorrecta", icono: "fa-xmark" },
  blanco: { texto: "Sin responder", icono: "fa-minus" }
};

// Misma separación de espacios que usa TemaExamenView en "completar".
function partirEnEspacios(texto) {
  return (texto || "").split(
    /(?:___|\*\*\*|---)\s*\d+\s*(?:___|\*\*\*|---)/g
  );
}

/* Solo sirve para avisar cuando la última respuesta guardada no
   coincide con la nota (que se fija en el primer intento). */
function estadoDeRespuesta(pregunta, respuesta) {
  if (pregunta.tipo === "verdadero_falso") {
    const props = pregunta.proposiciones || [];
    const marcas = respuesta || [];
    const completas =
      props.length > 0 &&
      props.every((_, i) => typeof marcas[i] === "boolean");
    if (!completas) return "blanco";
    return props.every((p, i) => marcas[i] === p.correct)
      ? "correcta"
      : "incorrecta";
  }
  if (respuesta === null || respuesta === undefined) return "blanco";
  return respuesta === pregunta.correct ? "correcta" : "incorrecta";
}

function Enunciado({ pregunta }) {
  if (!pregunta.q) return null;
  // En opción múltiple, la primera línea es la consigna y el resto
  // son proposiciones o datos.
  const [intro, ...resto] = pregunta.q
    .split("\n")
    .filter((linea) => linea.trim() !== "");

  return (
    <div className="revision__enunciado">
      <p>
        <LatexText>{intro}</LatexText>
      </p>
      {resto.length > 0 && (
        <div className="revision__enunciado-resto">
          {resto.map((linea, i) => (
            <p key={i}>
              <LatexText>{linea}</LatexText>
            </p>
          ))}
        </div>
      )}
    </div>
  );
}

function Alternativas({ opciones, correcta, marcada }) {
  return (
    <ol className="revision__alternativas">
      {opciones.map((valor, i) => {
        const esCorrecta = i === correcta;
        const esMarcada = i === marcada;
        const clase = esCorrecta
          ? " is-correcta"
          : esMarcada
            ? " is-incorrecta"
            : "";
        const etiqueta = esCorrecta
          ? esMarcada
            ? "Tu respuesta, correcta"
            : "Respuesta correcta"
          : esMarcada
            ? "Tu respuesta"
            : null;

        return (
          <li key={i} className={`revision__alt${clase}`}>
            <span className="revision__letra">{letraDe(i)}</span>
            <span className="revision__alt-texto">
              <LatexText>
                {Array.isArray(valor) ? valor.join(" · ") : valor}
              </LatexText>
            </span>
            {etiqueta && (
              <span className="revision__etiqueta">
                <i
                  className={`fas ${esCorrecta ? "fa-check" : "fa-xmark"}`}
                  aria-hidden="true"
                />
                {etiqueta}
              </span>
            )}
          </li>
        );
      })}
    </ol>
  );
}

function Proposiciones({ pregunta, respuesta }) {
  const marcas = respuesta || [];
  const nombre = (v) => (v ? "Verdadero" : "Falso");

  return (
    <ol className="revision__alternativas">
      {(pregunta.proposiciones || []).map((prop, i) => {
        const marcada = marcas[i];
        const respondida = typeof marcada === "boolean";
        const acierto = respondida && marcada === prop.correct;
        const clase = !respondida
          ? ""
          : acierto
            ? " is-correcta"
            : " is-incorrecta";

        return (
          <li key={i} className={`revision__alt revision__alt--vf${clase}`}>
            <span className="revision__letra">{i + 1}</span>
            <span className="revision__alt-texto">
              <LatexText>{prop.texto}</LatexText>
            </span>
            <span className="revision__veredicto">
              <span>
                Tu respuesta:{" "}
                <strong>{respondida ? nombre(marcada) : "ninguna"}</strong>
              </span>
              {!acierto && (
                <span className="revision__veredicto-correcta">
                  Correcta: <strong>{nombre(prop.correct)}</strong>
                </span>
              )}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

function Cuerpo({ pregunta, respuesta }) {
  if (pregunta.tipo === "verdadero_falso") {
    return <Proposiciones pregunta={pregunta} respuesta={respuesta} />;
  }

  const opciones = pregunta.opts || [];
  let contexto = null;

  if (pregunta.tipo === "completar") {
    const palabras = opciones[pregunta.correct] || [];
    const trozos = partirEnEspacios(pregunta.textoConEspacios);
    contexto = (
      <p className="revision__completar">
        {trozos.map((trozo, i) => (
          <span key={i}>
            <LatexText>{trozo}</LatexText>
            {i < trozos.length - 1 && (
              <span className="revision__hueco">
                <LatexText>{palabras[i] ?? "\u00A0"}</LatexText>
              </span>
            )}
          </span>
        ))}
      </p>
    );
  } else if (pregunta.tipo === "relacionar") {
    contexto = (
      <div className="revision__columnas">
        {[pregunta.columnaA, pregunta.columnaB].map((columna, c) => (
          <ul key={c}>
            {(columna || []).map((item, i) => (
              <li key={i}>
                <LatexText>{item}</LatexText>
              </li>
            ))}
          </ul>
        ))}
      </div>
    );
  }

  return (
    <>
      {contexto}
      <Alternativas
        opciones={opciones}
        correcta={pregunta.correct}
        marcada={respuesta}
      />
    </>
  );
}

export default function RevisionPregunta({
  item,
  numero,
  abierta,
  onToggle
}) {
  const { pregunta, estado, puntos, respuesta } = item;
  const info = ESTADOS[estado];
  const idPanel = `revision-pregunta-${numero}`;
  const notaDistinta =
    estadoDeRespuesta(pregunta, respuesta) !== estado;

  return (
    <li
      className={`revision is-${estado}${abierta ? " is-abierta" : ""}`}
    >
      <button
        type="button"
        className="revision__cabecera"
        onClick={onToggle}
        aria-expanded={abierta}
        aria-controls={abierta ? idPanel : undefined}
      >
        <span className="revision__marca" aria-hidden="true">
          <i className={`fas ${info.icono}`} />
        </span>
        <span className="revision__titulo">
          <span className="revision__numero">Pregunta {numero}</span>
          <span className="revision__estado">{info.texto}</span>
        </span>
        <span className="revision__puntos">
          {puntos > 0
            ? `+${puntos.toFixed ? puntos.toFixed(2) : puntos}`
            : puntos}{" "}
          <small>pts</small>
        </span>
        <i
          className={`fas fa-chevron-${abierta ? "up" : "down"} revision__chevron`}
          aria-hidden="true"
        />
      </button>

      {abierta && (
        <div id={idPanel}>
          <div className="revision__cuerpo">
            <ImagenPregunta src={pregunta.imagen} />
            <Enunciado pregunta={pregunta} />
            <Cuerpo pregunta={pregunta} respuesta={respuesta} />
            {notaDistinta && (
              <p className="revision__nota">
                La puntuación se fijó en tu primer intento (o al rendirte)
                y no cambia con respuestas posteriores.
              </p>
            )}
          </div>

          {pregunta.explicacion && (
            <section className="revision__explicacion">
              <h3>Explicación</h3>
              <div className="revision__explicacion-texto">
                <LatexText>{pregunta.explicacion}</LatexText>
              </div>
            </section>
          )}
        </div>
      )}
    </li>
  );
}
