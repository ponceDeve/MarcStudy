import { lazy, Suspense } from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { APP_PAGO } from "./lib/plataforma";
import { tieneLicencia } from "./lib/licencia";
import MiEstudioPage from "./pages/MiEstudio/MiEstudioPage";
const HorarioPage = lazy(() => import("./pages/Horario/HorarioPage"));
const RepasoPage = lazy(() => import("./pages/Repaso/RepasoPage"));
const ExamenPage = lazy(() => import("./pages/Examen/ExamenPage"));
const InglesPage = lazy(() => import("./pages/Ingles/InglesPage"));
const LicenciaPage = lazy(() => import("./pages/Licencia/LicenciaPage"));
const ComentariosPage = lazy(() => import("./pages/Comentarios/ComentariosPage"));
const ActualizarPage = lazy(() => import("./pages/Actualizar/ActualizarPage"));
// Solo APK y EXE. Aquí se usa __APP_PAGO__ directamente: con APP_PAGO
// (importado) la web igual generaría el archivo de esta pantalla.
const HistorialPage = __APP_PAGO__
  ? lazy(() => import("./pages/Historial/HistorialPage"))
  : null;
const ProgresoPage = __APP_PAGO__
  ? lazy(() => import("./pages/Progreso/ProgresoPage"))
  : null;
import { PomodoroProvider } from "./context/PomodoroContext";
import {
  FooterVisibilityProvider,
  useFooterVisibility,
} from "./context/FooterVisibilityContext";
import AppFooter from "./components/AppFooter";
import BienvenidaModal from "./components/BienvenidaModal";
import AvisoAppGlobal from "./components/AvisoAppGlobal";
import { PreguntaAgregarPomodoroGlobal } from "./components/PreguntaAgregarPomodoro";
import { useAtajosGlobales } from "./hooks/useAtajosGlobales";
function AppFooterGate() {
  const { footerHidden } = useFooterVisibility();
  return footerHidden ? null : <AppFooter />;
}
function AtajosGlobales() {
  useAtajosGlobales();
  return null;
}
export default function App() {
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL.replace(/\/$/, "") || "/"}>
      <AtajosGlobales />
      <PomodoroProvider>
        <FooterVisibilityProvider>
          <Suspense fallback={null}>
            <Routes>
              <Route path="/" element={<MiEstudioPage />} />
              <Route path="/pomodoro" element={<HorarioPage />} />
              <Route path="/repaso" element={<RepasoPage />} />
              <Route path="/examen" element={<ExamenPage />} />
              <Route path="/ingles" element={<InglesPage />} />
              <Route path="/licencia" element={<LicenciaPage />} />
              <Route path="/comentarios" element={<ComentariosPage />} />
              <Route path="/actualizar" element={<ActualizarPage />} />
              {APP_PAGO && tieneLicencia() && (
                <Route path="/historial" element={<HistorialPage />} />
              )}
              {APP_PAGO && tieneLicencia() && (
                <Route path="/progreso" element={<ProgresoPage />} />
              )}
            </Routes>
          </Suspense>
          <AppFooterGate />
          <PreguntaAgregarPomodoroGlobal />
          <AvisoAppGlobal />
          <BienvenidaModal />
        </FooterVisibilityProvider>
      </PomodoroProvider>
    </BrowserRouter>
  );
}