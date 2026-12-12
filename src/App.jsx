import { lazy, Suspense } from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import MiEstudioPage from "./pages/MiEstudio/MiEstudioPage";
const HorarioPage = lazy(() => import("./pages/Horario/HorarioPage"));
const RepasoPage = lazy(() => import("./pages/Repaso/RepasoPage"));
const ExamenPage = lazy(() => import("./pages/Examen/ExamenPage"));
const InglesPage = lazy(() => import("./pages/Ingles/InglesPage"));
const LicenciaPage = lazy(() => import("./pages/Licencia/LicenciaPage"));
import { PomodoroProvider } from "./context/PomodoroContext";
import {
  FooterVisibilityProvider,
  useFooterVisibility,
} from "./context/FooterVisibilityContext";
import AppFooter from "./components/AppFooter";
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
            </Routes>
          </Suspense>
          <AppFooterGate />
          <PreguntaAgregarPomodoroGlobal />
          <AvisoAppGlobal />
        </FooterVisibilityProvider>
      </PomodoroProvider>
    </BrowserRouter>
  );
}