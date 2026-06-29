import { Routes, Route, Navigate } from "react-router-dom";
import ProtectedRoute from "./routes/ProtectedRoute";
import MainLayout from "./components/MainLayout";

import LoginPage from "./pages/LoginPage";
import DashboardPage from "./pages/DashboardPage";
import PacientesListPage from "./pages/PacientesListPage";
import PacienteFormPage from "./pages/PacienteFormPage";
import PacienteDetailPage from "./pages/PacienteDetailPage";
import FichasPage from "./pages/FichasPage";
import CalendarioPage from "./pages/CalendarioPage";
import AsistenciaPage from "./pages/AsistenciaPage";
import FisioterapeutasPage from "./pages/FisioterapeutasPage";

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />

      <Route
        path="/"
        element={
          <ProtectedRoute>
            <MainLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Navigate to="/dashboard" replace />} />
        <Route path="dashboard" element={<DashboardPage />} />

        <Route path="pacientes" element={<PacientesListPage />} />
        <Route path="pacientes/nuevo" element={<PacienteFormPage />} />
        <Route path="pacientes/:id" element={<PacienteDetailPage />} />
        <Route path="pacientes/:id/editar" element={<PacienteFormPage />} />

        <Route
          path="fichas"
          element={
            <ProtectedRoute roles={["administrador", "fisioterapeuta"]}>
              <FichasPage />
            </ProtectedRoute>
          }
        />

        <Route path="calendario" element={<CalendarioPage />} />
        <Route path="asistencia" element={<AsistenciaPage />} />

        <Route
          path="fisioterapeutas"
          element={
            <ProtectedRoute roles={["administrador"]}>
              <FisioterapeutasPage />
            </ProtectedRoute>
          }
        />
      </Route>

      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}
