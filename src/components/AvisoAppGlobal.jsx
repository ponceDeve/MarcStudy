import { useEffect } from "react";
import AvisoApp from "./AvisoApp";
import ActivarLicenciaModal from "./ActivarLicenciaModal";
import {
  useAvisoApp,
  cerrarAvisoApp,
  useActivacionAbierta,
  cerrarActivacion,
} from "../lib/limitesWeb";
import { revalidarLicencia } from "../lib/licencia";

// Se monta una sola vez en App.jsx. Dibuja el aviso de "solo en la app con
// licencia" y la pantalla para activar la clave, y al abrir la app revisa
// de vez en cuando que la licencia siga vigente.
export default function AvisoAppGlobal() {
  const texto = useAvisoApp();
  const activacion = useActivacionAbierta();

  useEffect(() => {
    revalidarLicencia();
  }, []);

  return (
    <>
      <AvisoApp
        open={!!texto}
        onClose={cerrarAvisoApp}
        titulo="Disponible en la app"
        texto={texto || ""}
      />
      <ActivarLicenciaModal open={activacion} onClose={cerrarActivacion} />
    </>
  );
}
