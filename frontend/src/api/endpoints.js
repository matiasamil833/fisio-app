import api from "./client";

// ----- Autenticación -----
export const login = (email, password) => api.post("/auth/login", { email, password });
export const getMe = () => api.get("/auth/me");
export const requestPasswordReset = (email) => api.post("/auth/password-reset/request", { email });
export const confirmPasswordReset = (token, nueva_password) =>
  api.post("/auth/password-reset/confirm", { token, nueva_password });

// ----- Usuarios / Fisioterapeutas (solo Administrador) -----
export const listarUsuarios = (params) => api.get("/usuarios", { params });
export const obtenerUsuario = (id) => api.get(`/usuarios/${id}`);
export const crearUsuario = (data) => api.post("/usuarios", data);
export const actualizarUsuario = (id, data) => api.put(`/usuarios/${id}`, data);
export const activarUsuario = (id) => api.patch(`/usuarios/${id}/activar`);
export const desactivarUsuario = (id) => api.patch(`/usuarios/${id}/desactivar`);

// ----- Pacientes -----
export const listarPacientes = (params) => api.get("/pacientes", { params });
export const obtenerPaciente = (id) => api.get(`/pacientes/${id}`);
export const crearPaciente = (data) => api.post("/pacientes", data);
export const actualizarPaciente = (id, data) => api.put(`/pacientes/${id}`, data);
export const darBajaPaciente = (id, data) => api.patch(`/pacientes/${id}/baja`, data);
export const reactivarPaciente = (id) => api.patch(`/pacientes/${id}/reactivar`);

// ----- Historial clínico -----
export const listarHistorialPaciente = (pacienteId) => api.get(`/historial/paciente/${pacienteId}`);
export const crearEventoHistorial = (data) => api.post("/historial", data);
export const subirAdjunto = (eventoId, file) => {
  const formData = new FormData();
  formData.append("archivo", file);
  return api.post(`/historial/${eventoId}/adjuntos`, formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
};

// ----- Fichas de tratamiento -----
export const listarFichas = (params) => api.get("/fichas", { params });
export const obtenerFicha = (id) => api.get(`/fichas/${id}`);
export const crearFicha = (data) => api.post("/fichas", data);
export const renovarFicha = (id, data) => api.patch(`/fichas/${id}/renovar`, data);
export const cerrarFicha = (id, data) => api.patch(`/fichas/${id}/cerrar`, data);

// ----- Sesiones / Calendario -----
export const listarSesiones = (params) => api.get("/sesiones", { params });
export const crearSesion = (data) => api.post("/sesiones", data);
export const modificarSesion = (id, data) => api.put(`/sesiones/${id}`, data);
export const cancelarSesion = (id) => api.patch(`/sesiones/${id}/cancelar`);
export const franjasLibres = (params) => api.get("/sesiones/disponibilidad/huecos", { params });

// ----- Asistencias -----
export const ficharAsistencia = (data) => api.post("/asistencias", data);
export const listarAsistencias = (params) => api.get("/asistencias", { params });
