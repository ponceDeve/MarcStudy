// Página privada /comentarios. La seguridad la pone firestore.rules:
// solo la cuenta de Google del administrador puede leer "reportes".
import { useCallback, useEffect, useState } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { getFirestore, collection, query, orderBy, limit, getDocs } from "firebase/firestore/lite";
import { auth } from "../../lib/firebase";
import { entrarConGoogle, salirDeGoogle } from "../../lib/nube";
import "../../styles/_comentarios.scss";

const FILTROS = [
  ["todos", "Todos"],
  ["error", "Errores"],
  ["consulta", "Consultas"],
];

export default function ComentariosPage() {
  const [usuario, setUsuario] = useState(null);
  const [lista, setLista] = useState([]);
  const [filtro, setFiltro] = useState("todos");
  const [estado, setEstado] = useState("cargando"); // cargando | listo | denegado | fallo

  useEffect(
    () => onAuthStateChanged(auth, (u) => setUsuario(u && !u.isAnonymous ? u : null)),
    []
  );

  const cargar = useCallback(async () => {
    setEstado("cargando");
    try {
      const consulta = query(
        collection(getFirestore(auth.app), "reportes"),
        orderBy("creado", "desc"),
        limit(100)
      );
      const resultado = await getDocs(consulta);
      setLista(resultado.docs.map((d) => ({ id: d.id, ...d.data() })));
      setEstado("listo");
    } catch (e) {
      console.warn(e);
      setLista([]);
      setEstado(e?.code === "permission-denied" ? "denegado" : "fallo");
    }
  }, []);

  useEffect(() => {
    if (usuario) cargar();
    else setLista([]);
  }, [usuario, cargar]);

  const visibles = lista.filter((r) => filtro === "todos" || r.tipo === filtro);

  if (!usuario) {
    return (
      <main className="comentarios">
        <h1>Comentarios</h1>
        <p>Esta página es solo para el administrador.</p>
        <button type="button" className="comentarios__btn" onClick={entrarConGoogle}>
          Entrar con Google
        </button>
      </main>
    );
  }

  return (
    <main className="comentarios">
      <h1>Comentarios</h1>
      <div className="comentarios__barra">
        {FILTROS.map(([id, texto]) => (
          <button
            key={id}
            type="button"
            className="comentarios__btn"
            aria-pressed={filtro === id}
            onClick={() => setFiltro(id)}
          >
            {texto}
          </button>
        ))}
        <button type="button" className="comentarios__btn" onClick={cargar}>Actualizar</button>
        <button type="button" className="comentarios__btn" onClick={salirDeGoogle}>Salir</button>
      </div>
      {estado === "cargando" && <p role="status">Cargando…</p>}
      {estado === "denegado" && <p role="alert">Esta cuenta no tiene permiso para ver los comentarios.</p>}
      {estado === "fallo" && <p role="alert">No se pudieron cargar. Revisa tu conexión.</p>}
      {estado === "listo" && visibles.length === 0 && <p>Todavía no hay comentarios.</p>}
      {visibles.map((r) => (
        <article key={r.id} className="comentarios__tarjeta">
          <p className="comentarios__meta">
            {r.tipo === "error" ? "Error" : "Consulta"} ·{" "}
            {r.creado?.toDate().toLocaleString("es-PE")} · v{r.version}
          </p>
          <h2>{r.asunto}</h2>
          <p className="comentarios__texto">{r.descripcion}</p>
          <a href={`mailto:${r.correo}?subject=${encodeURIComponent("Re: " + r.asunto)}`}>
            Responder a {r.correo}
          </a>
        </article>
      ))}
    </main>
  );
}
