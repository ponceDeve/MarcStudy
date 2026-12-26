// Avatares del perfil. Las imÃ¡genes viven en public/avatares/ y se llaman
// 01.png, 02.png ... (cambia la extensiÃ³n aquÃ­ si las tuyas son .webp o .jpg).
import { APP_PAGO } from "./plataforma";
import { tieneLicencia } from "./licencia";

export const AVATARES_TOTAL = 30;
export const AVATARES_EXT = "webp";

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
// En la web los avatares no existen: si el perfil trae uno (guardado antes o
// enviado por un rival de la app) devuelve null y se muestra el Ã­cono genÃ©rico.
// La foto propia subida por el usuario se muestra en todas las versiones.
export function resolverFoto(foto) {
  if (!foto) return null;
  if (esAvatar(foto)) {
    return (APP_PAGO && tieneLicencia()) ? urlAvatar(foto.slice(PREFIJO.length)) : null;
  }
  return foto;
}
