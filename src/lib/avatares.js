// Avatares del perfil. Las imágenes viven en public/avatares/ y se llaman
// 01.png, 02.png ... (cambia la extensión aquí si las tuyas son .webp o .jpg).
export const AVATARES_TOTAL = 30;
export const AVATARES_EXT = "png";

const PREFIJO = "avatar:";

export const listaAvatares = () =>
  Array.from({ length: AVATARES_TOTAL }, (_, i) =>
    String(i + 1).padStart(2, "0")
  );

export const valorAvatar = (id) => `${PREFIJO}${id}`;

export const esAvatar = (foto) =>
  typeof foto === "string" && foto.startsWith(PREFIJO);

export const urlAvatar = (id) =>
  `${import.meta.env.BASE_URL}avatares/${id}.${AVATARES_EXT}`;

// Convierte lo guardado en el perfil ("avatar:07" o una foto subida en base64)
// en algo que se puede poner en <img src>.
export function resolverFoto(foto) {
  if (!foto) return null;
  return esAvatar(foto) ? urlAvatar(foto.slice(PREFIJO.length)) : foto;
}
