// Gráfico opcional de una pregunta: acepta URL (https://...) o ruta dentro de public/.
export default function ImagenPregunta({ src }) {
  if (!src) return null;
  const url = /^(https?:)?\/\/|^data:/i.test(src)
    ? src
    : `${import.meta.env.BASE_URL}${String(src).replace(/^\/+/, "")}`;
  return (
    <img
      src={url}
      alt="Gráfico de la pregunta"
      loading="lazy"
      style={{
        display: "block",
        maxWidth: "100%",
        maxHeight: "360px",
        margin: "0 auto 16px",
        borderRadius: "8px",
        background: "#fff",
      }}
    />
  );
}
