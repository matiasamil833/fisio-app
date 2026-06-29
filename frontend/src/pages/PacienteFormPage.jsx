import { useEffect, useState } from "react";
import { Box, Paper, Typography, TextField, Grid, Button, Alert } from "@mui/material";
import { useNavigate, useParams } from "react-router-dom";
import { usePacienteStore } from "../store/pacienteStore";
import * as api from "../api/endpoints";
import FisioterapeutaAutocomplete from "../components/FisioterapeutaAutocomplete";

const CAMPOS_INICIALES = {
  nombre: "", apellidos: "", dni: "", fecha_nacimiento: "",
  telefono: "", email: "", direccion: "",
  alergias: "", patologias_previas: "", medicacion: "",
};

export default function PacienteFormPage() {
  const navigate = useNavigate();
  const { id } = useParams(); // si existe -> modo edición
  const { agregarPaciente, editarPaciente } = usePacienteStore();
  const [form, setForm] = useState(CAMPOS_INICIALES);
  const [fisioSeleccionado, setFisioSeleccionado] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (id) {
      api.obtenerPaciente(id).then(({ data }) => {
        setForm({ ...CAMPOS_INICIALES, ...data });
        if (data.fisioterapeuta_id) {
          api.obtenerUsuario(data.fisioterapeuta_id).then(({ data: fisio }) => setFisioSeleccionado(fisio)).catch(() => {});
        }
      });
    }
  }, [id]);

  const handleChange = (campo) => (e) => setForm({ ...form, [campo]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    try {
      const payload = { ...form, fisioterapeuta_id: fisioSeleccionado?.id || null };
      if (id) {
        await editarPaciente(Number(id), payload);
      } else {
        await agregarPaciente(payload);
      }
      navigate("/pacientes");
    } catch (err) {
      setError(err.response?.data?.detail || "Error al guardar el paciente");
    }
  };

  return (
    <Box>
      <Typography variant="h4" gutterBottom>{id ? "Editar paciente" : "Alta de paciente"}</Typography>
      <Paper sx={{ p: 3 }} component="form" onSubmit={handleSubmit}>
        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

        <Typography variant="h6" gutterBottom>Datos personales</Typography>
        <Grid container spacing={2} sx={{ mb: 2 }}>
          <Grid item xs={12} sm={4}><TextField label="Nombre" fullWidth required value={form.nombre} onChange={handleChange("nombre")} /></Grid>
          <Grid item xs={12} sm={4}><TextField label="Apellidos" fullWidth required value={form.apellidos} onChange={handleChange("apellidos")} /></Grid>
          <Grid item xs={12} sm={4}><TextField label="DNI" fullWidth required disabled={!!id} value={form.dni} onChange={handleChange("dni")} /></Grid>
          <Grid item xs={12} sm={4}>
            <TextField type="date" label="Fecha de nacimiento" fullWidth required InputLabelProps={{ shrink: true }}
              value={form.fecha_nacimiento} onChange={handleChange("fecha_nacimiento")} />
          </Grid>
          <Grid item xs={12} sm={4}><TextField label="Teléfono" fullWidth value={form.telefono} onChange={handleChange("telefono")} /></Grid>
          <Grid item xs={12} sm={4}><TextField label="Email" type="email" fullWidth value={form.email} onChange={handleChange("email")} /></Grid>
          <Grid item xs={12}><TextField label="Dirección" fullWidth value={form.direccion} onChange={handleChange("direccion")} /></Grid>
        </Grid>

        <Typography variant="h6" gutterBottom>Datos clínicos</Typography>
        <Grid container spacing={2} sx={{ mb: 2 }}>
          <Grid item xs={12}><TextField label="Alergias" fullWidth multiline rows={2} value={form.alergias} onChange={handleChange("alergias")} /></Grid>
          <Grid item xs={12}><TextField label="Patologías previas" fullWidth multiline rows={2} value={form.patologias_previas} onChange={handleChange("patologias_previas")} /></Grid>
          <Grid item xs={12}><TextField label="Medicación" fullWidth multiline rows={2} value={form.medicacion} onChange={handleChange("medicacion")} /></Grid>
        </Grid>

        <Typography variant="h6" gutterBottom>Asignación</Typography>
        <Grid container spacing={2} sx={{ mb: 2 }}>
          <Grid item xs={12} sm={6}>
            <FisioterapeutaAutocomplete value={fisioSeleccionado} onChange={setFisioSeleccionado} label="Fisioterapeuta responsable" />
          </Grid>
        </Grid>

        <Box sx={{ display: "flex", gap: 2, mt: 2 }}>
          <Button type="submit" variant="contained">{id ? "Guardar cambios" : "Crear paciente"}</Button>
          <Button onClick={() => navigate("/pacientes")}>Cancelar</Button>
        </Box>
      </Paper>
    </Box>
  );
}
