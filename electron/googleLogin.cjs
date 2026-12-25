// Inicio de sesión con Google en Windows: abre el navegador del sistema y recibe
// la respuesta en un servidor local temporal (OAuth para escritorio, con PKCE).
// Necesita electron/google-oauth.json: el JSON de la credencial «Aplicación de
// escritorio», creada en el MISMO proyecto de Firebase.
const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");

const ESPERA = 3 * 60 * 1000;
let cancelarAnterior = null;

const pagina = (texto) =>
  `<!doctype html><html lang="es"><meta charset="utf-8"><title>MarcStudy</title><body style="font-family:system-ui,sans-serif;text-align:center;padding:3rem"><h2>${texto}</h2><p>Puedes cerrar esta pestaña y volver a MarcStudy.</p><script>history.replaceState(null,"","/")</script></body></html>`;

function leerCredencial() {
  try {
    const json = JSON.parse(fs.readFileSync(path.join(__dirname, "google-oauth.json"), "utf8"));
    const c = json.installed;
    return c?.client_id && c?.client_secret ? c : null;
  } catch {
    return null;
  }
}

// Devuelve { idToken } o { error }.
function entrarConGoogle(abrirNavegador) {
  const credencial = leerCredencial();
  if (!credencial) return Promise.resolve({ error: "falta_credencial" });
  cancelarAnterior?.(); // si se pulsa de nuevo, se descarta el intento anterior

  const verificador = crypto.randomBytes(48).toString("base64url");
  const desafio = crypto.createHash("sha256").update(verificador).digest("base64url");
  const state = crypto.randomBytes(16).toString("base64url");

  return new Promise((resolve) => {
    let redirect = "";
    let terminado = false;

    const terminar = (resultado) => {
      if (terminado) return;
      terminado = true;
      clearTimeout(reloj);
      cancelarAnterior = null;
      servidor.close();
      resolve(resultado);
    };

    const servidor = http.createServer(async (req, res) => {
      const q = new URL(req.url, "http://127.0.0.1").searchParams;
      // Solo se atiende la respuesta de este intento.
      if (q.get("state") !== state) {
        res.writeHead(404);
        return res.end();
      }
      const responder = (texto) => {
        res.writeHead(200, {
          "Content-Type": "text/html; charset=utf-8",
          "Cache-Control": "no-store",
          Connection: "close",
        });
        res.end(pagina(texto));
      };

      const code = q.get("code");
      if (!code) {
        responder("No se inició sesión");
        return terminar({ error: q.get("error") === "access_denied" ? "cancelado" : "sin_codigo" });
      }

      try {
        const r = await fetch("https://oauth2.googleapis.com/token", {
          method: "POST",
          body: new URLSearchParams({
            code,
            client_id: credencial.client_id,
            client_secret: credencial.client_secret,
            code_verifier: verificador,
            redirect_uri: redirect,
            grant_type: "authorization_code",
          }),
          signal: AbortSignal.timeout(15000),
        });
        const datos = await r.json();
        if (!datos.id_token) throw new Error(datos.error || "sin_token");
        responder("Listo");
        terminar({ idToken: datos.id_token });
      } catch (e) {
        responder("No se pudo iniciar sesión");
        terminar({ error: e.message });
      }
    });

    const reloj = setTimeout(() => terminar({ error: "tiempo_agotado" }), ESPERA);
    cancelarAnterior = () => terminar({ error: "cancelado" });

    servidor.on("error", () => terminar({ error: "sin_puerto" }));
    servidor.listen(0, "127.0.0.1", () => {
      redirect = `http://127.0.0.1:${servidor.address().port}`;
      const url =
        "https://accounts.google.com/o/oauth2/v2/auth?" +
        new URLSearchParams({
          client_id: credencial.client_id,
          redirect_uri: redirect,
          response_type: "code",
          scope: "openid email profile",
          code_challenge: desafio,
          code_challenge_method: "S256",
          state,
          prompt: "select_account",
        });
      Promise.resolve(abrirNavegador(url)).catch(() => terminar({ error: "no_abre_navegador" }));
    });
  });
}

module.exports = { entrarConGoogle };
