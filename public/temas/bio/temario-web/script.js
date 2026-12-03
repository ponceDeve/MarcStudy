// Lógica de la página. Usa TEMARIO/PREFIJOS (data.js) y los constructores de prompts.js.
const CURSOS = [
  "Habilidad Verbal", "Lenguaje", "Literatura", "Filosofía", "Historia Universal",
  "Historia del Perú", "Geografía", "Educación Cívica", "Economía", "Psicología",
  "Biología", "Física", "Química", "Habilidad Lógico Matemático", "Aritmética",
  "Álgebra", "Geometría", "Trigonometría"
];
const PASOS = [
  { id: "1", label: "1 · Apuntes" },
  { id: "2", label: "2 · JSON" },
  { id: "3", label: "3 · Examen" }
];
const CLAVE_LS = "temario_web_copiados";

const $curso = document.getElementById("curso");
const $semana = document.getElementById("semana");
const $buscar = document.getElementById("buscar");
const $lista = document.getElementById("lista");
const $toast = document.getElementById("toast");

let copiados = leerCopiados();
let toastTimer = null;

function leerCopiados() {
  try { return JSON.parse(localStorage.getItem(CLAVE_LS)) || {}; } catch (e) { return {}; }
}
function guardarCopiados() {
  try { localStorage.setItem(CLAVE_LS, JSON.stringify(copiados)); } catch (e) { /* sin storage */ }
}
function sinAcentos(t) {
  return String(t).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}
function esc(t) {
  return String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
}

// [{ semana: 1, temas: [...] }, …] en orden.
function semanasDelCurso(curso) {
  const semanas = TEMARIO[curso] || {};
  return Object.keys(semanas)
    .sort((a, b) => numeroSemana(a) - numeroSemana(b))
    .map((k) => ({ semana: numeroSemana(k), temas: semanas[k].flat().filter(Boolean) }));
}
function inicioSemana(curso, semana) {
  let acum = 0;
  for (const s of semanasDelCurso(curso)) {
    if (s.semana === semana) return acum;
    acum += s.temas.length;
  }
  return acum;
}
function numeroDeTema(curso, tema) {
  let acum = 0;
  for (const s of semanasDelCurso(curso)) {
    const i = s.temas.indexOf(tema);
    if (i !== -1) return acum + i + 1;
    acum += s.temas.length;
  }
  return null;
}
// "Semana N: tema | tema" (formato que esperan los constructores de prompts).
function temarioTexto(curso) {
  return semanasDelCurso(curso)
    .map((s) => `Semana ${s.semana}: ${s.temas.join(" | ")}`)
    .join("\n");
}

function avisar(msg, error = false) {
  $toast.textContent = msg;
  $toast.classList.toggle("error", error);
  $toast.classList.add("ver");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $toast.classList.remove("ver"), 1800);
}

async function copiarPaso(curso, tema, paso) {
  let texto;
  if (paso === "1") {
    texto = construirPromptRepaso({ curso, tema, temarioCurso: temarioTexto(curso), paraJson: true });
    // Se abre en el mismo clic para que el navegador no lo bloquee.
    window.open("https://claude.ai/new", "_blank", "noopener,noreferrer");
  } else if (paso === "2") {
    texto = construirPromptJson({ curso, tema, temarioCurso: temarioTexto(curso) });
  } else {
    texto = construirPromptExamen({ curso, tema });
  }
  const ok = await copiarTexto(texto);
  if (!ok) return avisar("No se pudo copiar", true);
  const clave = `${curso}|${tema}`;
  copiados[clave] = { ...(copiados[clave] || {}), [paso]: true };
  guardarCopiados();
  avisar(`✓ Paso ${paso} copiado`);
  render();
}

function resaltar(texto, q) {
  if (!q) return esc(texto);
  const i = sinAcentos(texto).indexOf(q);
  if (i === -1) return esc(texto);
  return esc(texto.slice(0, i)) + "<mark>" + esc(texto.slice(i, i + q.length)) + "</mark>" + esc(texto.slice(i + q.length));
}

function filaTema(curso, tema, numero, q) {
  const c = copiados[`${curso}|${tema}`] || {};
  const botones = PASOS.map((p) =>
    `<button type="button" class="paso${c[p.id] ? " copiado" : ""}" data-curso="${esc(curso)}" data-tema="${esc(tema)}" data-paso="${p.id}">${p.label}</button>`
  ).join("");
  return `<div class="item${c["1"] ? " hecho" : ""}">
    <div class="tema">${numero != null ? `<span class="num">${numero}.</span>` : ""}${resaltar(tema, q)}</div>
    <div class="pasos">${botones}</div>
  </div>`;
}

function render() {
  const q = sinAcentos($buscar.value.trim());
  let html = "";
  if (q) {
    // Búsqueda global en todos los cursos.
    CURSOS.forEach((curso) => {
      const hits = [];
      semanasDelCurso(curso).forEach((s) => s.temas.forEach((t) => {
        if (sinAcentos(t).includes(q)) hits.push(t);
      }));
      if (hits.length) {
        html += `<h2 class="curso-titulo">${esc(curso)}</h2>`;
        html += hits.map((t) => filaTema(curso, t, numeroDeTema(curso, t), q)).join("");
      }
    });
    if (!html) html = `<p class="vacio">Ningún tema coincide con la búsqueda.</p>`;
  } else {
    const curso = $curso.value;
    const sem = $semana.value;
    const bloques = semanasDelCurso(curso).filter((s) => sem === "todas" || String(s.semana) === sem);
    bloques.forEach((s) => {
      if (sem === "todas") html += `<h2 class="curso-titulo">Semana ${s.semana}</h2>`;
      const ini = inicioSemana(curso, s.semana);
      html += s.temas.map((t, i) => filaTema(curso, t, ini + i + 1, "")).join("");
    });
    if (!html) html = `<p class="vacio">Sin temas para mostrar.</p>`;
  }
  $lista.innerHTML = html;
}

function llenarSemanas() {
  const sems = semanasDelCurso($curso.value);
  $semana.innerHTML =
    sems.map((s) => `<option value="${s.semana}">Semana ${s.semana}</option>`).join("") +
    `<option value="todas">Todas</option>`;
}

$curso.innerHTML = CURSOS.map((c) => `<option>${esc(c)}</option>`).join("");
$curso.addEventListener("change", () => { llenarSemanas(); render(); });
$semana.addEventListener("change", render);
$buscar.addEventListener("input", render);
$lista.addEventListener("click", (e) => {
  const b = e.target.closest(".paso");
  if (b) copiarPaso(b.dataset.curso, b.dataset.tema, b.dataset.paso);
});
document.getElementById("limpiar").addEventListener("click", () => {
  if (!confirm("¿Quitar todas las marcas de copiado?")) return;
  copiados = {};
  guardarCopiados();
  render();
});

llenarSemanas();
render();
