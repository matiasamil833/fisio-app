import { create } from "zustand";
import * as apiEndpoints from "../api/endpoints";

export const usePacienteStore = create((set, get) => ({
  pacientes: [],
  cargando: false,
  error: null,
  pacienteSeleccionado: null,

  cargarPacientes: async (params = { activo: true }) => {
    set({ cargando: true, error: null });
    try {
      const { data } = await apiEndpoints.listarPacientes(params);
      set({ pacientes: data, cargando: false });
    } catch (err) {
      set({ error: err.response?.data?.detail || "Error al cargar pacientes", cargando: false });
    }
  },

  seleccionarPaciente: async (id) => {
    const { data } = await apiEndpoints.obtenerPaciente(id);
    set({ pacienteSeleccionado: data });
    return data;
  },

  agregarPaciente: async (payload) => {
    const { data } = await apiEndpoints.crearPaciente(payload);
    set({ pacientes: [...get().pacientes, data] });
    return data;
  },

  editarPaciente: async (id, payload) => {
    const { data } = await apiEndpoints.actualizarPaciente(id, payload);
    set({ pacientes: get().pacientes.map((p) => (p.id === id ? data : p)) });
    return data;
  },

  bajaPaciente: async (id, payload) => {
    const { data } = await apiEndpoints.darBajaPaciente(id, payload);
    set({ pacientes: get().pacientes.filter((p) => p.id !== id) });
    return data;
  },
}));
