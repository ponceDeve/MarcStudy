// Límite del multijugador en la web. La lógica común vive en limitesWeb.js.
import {
  LIMITES,
  restantes,
  hayCupo as hayCupoWeb,
  yaContada as yaContadaWeb,
  registrar,
  opcionDescarga,
} from "./limitesWeb";

import { APP_PAGO } from "./plataforma";

export const LIMITE_WEB = LIMITES.duelo;
export { opcionDescarga };

export const partidasRestantes = () =>
  APP_PAGO ? Infinity : restantes("duelo");
export const hayCupo = () => APP_PAGO || hayCupoWeb("duelo");
export const yaContada = (codigo) => yaContadaWeb("duelo", codigo);
export const registrarPartida = (codigo) => registrar("duelo", codigo);
