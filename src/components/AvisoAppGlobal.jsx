import AvisoApp from "./AvisoApp";
import { useAvisoApp, cerrarAvisoApp } from "../lib/limitesWeb";

// Se monta una sola vez en App.jsx y muestra el aviso cuando alguna función
// reservada a la app se intenta usar en la web (ver puedeUsarFuncion).
export default function AvisoAppGlobal() {
  const texto = useAvisoApp();

  return (
    <AvisoApp
      open={!!texto}
      onClose={cerrarAvisoApp}
      titulo="Disponible en la app"
      texto={texto || ""}
    />
  );
}
