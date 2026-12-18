import { useEffect, useRef, useState } from "react";
import { GOOGLE_CLIENT_ID } from "../lib/configTienda";
import {
  loginNativo,
  iniciarSesionNativa,
  iniciarSesionConIdToken,
  pedirNonceWeb,
} from "../lib/licencia";

let cargaGsi = null;
function cargarGsi() {
  if (window.google?.accounts?.id) return Promise.resolve();
  if (!cargaGsi) {
    cargaGsi = new Promise((resolver, rechazar) => {
      const s = document.createElement("script");
      s.src = "https://accounts.google.com/gsi/client";
      s.async = true;
      s.onload = resolver;
      s.onerror = () => {
        cargaGsi = null;
        rechazar(new Error("gsi"));
      };
      document.head.appendChild(s);
    });
  }
  return cargaGsi;
}

// Web: botón oficial de Google Identity Services. El servidor verifica el token.
function BotonGoogleWeb() {
  const contenedor = useRef(null);
  const [fallo, setFallo] = useState("");

  useEffect(() => {
    let cancelado = false;
    (async () => {
      try {
        await cargarGsi();
        const nonce = await pedirNonceWeb(); // un solo uso: evita repetir un token capturado
        if (cancelado) return;
        if (!nonce) throw new Error("nonce");
        window.google.accounts.id.initialize({
          client_id: GOOGLE_CLIENT_ID,
          nonce,
          callback: (respuesta) => iniciarSesionConIdToken(respuesta.credential),
        });
        window.google.accounts.id.renderButton(contenedor.current, {
          type: "standard",
          theme: "outline",
          size: "large",
          text: "continue_with",
          shape: "pill",
          locale: "es",
          width: 260,
        });
      } catch {
        if (!cancelado) setFallo("No se pudo cargar Google. Revisa tu conexión e intenta de nuevo.");
      }
    })();
    return () => {
      cancelado = true;
    };
  }, []);

  if (fallo) return <p className="duelo-error">{fallo}</p>;
  return <div ref={contenedor} style={{ display: "flex", justifyContent: "center" }} />;
}

// «Continuar con Google»: en el EXE y el APK abre el navegador del sistema; en la
// web usa el botón oficial de Google.
export default function BotonGoogle() {
  if (loginNativo()) {
    return (
      <button
        type="button"
        className="duelo-btn duelo-btn--primary"
        onClick={() => iniciarSesionNativa()}
      >
        <i className="fa-brands fa-google" aria-hidden="true" /> Continuar con Google
      </button>
    );
  }
  if (!GOOGLE_CLIENT_ID) {
    return <p className="duelo-ayuda">El inicio de sesión con Google todavía no está disponible.</p>;
  }
  return <BotonGoogleWeb />;
}
