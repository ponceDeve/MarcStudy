import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";
function redirigirRaizABase() {
  return {
    name: "redirigir-raiz-a-base",
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if (req.url === "/" || req.url === "") {
          res.writeHead(302, {
            Location: "/MarcStudy/",
          });
          res.end();
          return;
        }
        next();
      });
    },
  };
}
export default defineConfig(({ mode }) => {
  // "android" = compilación para el APK; lo demás sigue igual (web y Electron)
  const esApk = mode === "android";
  // TODO ABIERTO (por ahora): la web también incluye las funciones de pago.
  // Para cobrar, vuelve a:  const esPago = mode === "android" || mode === "exe";
  // y pon EXIGIR_LICENCIA = true en src/lib/configTienda.js.
  const esPago = true;
  return {
  base: esApk ? "/" : "/MarcStudy/",
  define: {
    __APP_PAGO__: JSON.stringify(esPago),
  },
  plugins: [
    redirigirRaizABase(),
    react(),
    VitePWA({
      disable: esApk,
      strategies: "injectManifest",
      srcDir: "src",
      filename: "sw.js",
      injectRegister: "auto",
      injectManifest: {
        injectionPoint: undefined,
      },
      manifest: {
        name: "MarcStudy",
        short_name: "MarcStudy",
        description:
          "Aplicación de estudio para preparar el examen de admisión de la UNMSM",
        theme_color: "#F3F4F1",
        background_color: "#F3F4F1",
        display: "standalone",
        start_url: "/MarcStudy/",
        scope: "/MarcStudy/",
        icons: [
          {
            src: "/MarcStudy/icon.png",
            sizes: "192x192",
            type: "image/png",
          },
          {
            src: "/MarcStudy/icon.png",
            sizes: "512x512",
            type: "image/png",
          },
          {
            src: "/MarcStudy/icon.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "maskable",
          },
        ],
      },
    }),
  ],
  server: {
    port: 3000,
    open: true,
  },
};
});