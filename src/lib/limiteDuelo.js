// Límite del multijugador en la web. La lógica común vive en limitesWeb.js.
import {
  LIMITES,
  restantes,
  hayCupo as hayCupoWeb,
  yaContada as yaContadaWeb,
  registrar,
  opcionDescarga,
} from "./limitesWeb";

export const LIMITE_WEB = LIMITES.duelo;
export { opcionDescarga };

export const partidasRestantes = () => restantes("duelo");
export const hayCupo = () => hayCupoWeb("duelo");
export const yaContada = (codigo) => yaContadaWeb("duelo", codigo);
export const registrarPartida = (codigo) => registrar("duelo", codigo);
