import { useEffect, useMemo, useState } from "react";
import {
  Box, Typography, Paper, ToggleButtonGroup, ToggleButton, Button, IconButton,
  Dialog, DialogTitle, DialogContent, DialogActions, TextField, Chip, Stack, Alert,
} from "@mui/material";
import ChevronLeftIcon from "@mui/icons-material/ChevronLeft";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import AddIcon from "@mui/icons-material/Add";
import * as api from "../api/endpoints";
import PacienteAutocomplete from "../components/PacienteAutocomplete";
import FisioterapeutaAutocomplete from "../components/FisioterapeutaAutocomplete";

const ESTADO_COLOR = {
  programada: "primary",
  realizada: "success",
  cancelada: "default",
  no_asistio: "error",
};

function inicioFin(vista, fecha) {
  const d = new Date(fecha);
  if (vista === "dia") {
    const inicio = new Date(d.setHours(0, 0, 0, 0));
    const fin = new Date(d.setHours(23, 59, 59, 999));
    return { inicio, fin };
  }
  if (vista === "semana") {
    const dia = d.getDay() || 7; // lunes=1..domingo=7
    const inicio = new Date(d);
    inicio.setDate(d.getDate() - dia + 1);
    inicio.setHours(0, 0, 0, 0);
    const fin = new Date(inicio);
    fin.setDate(inicio.getDate() + 6);
    fin.setHours(23, 59, 59, 999);
    return { inicio, fin };
  }
  // mes
  const inicio = new Date(d.getFullYear(), d.getMonth(), 1);
  const fin = new Date(d.getFullYear(), d.getMonth() + 1, 0, 23, 59, 59, 999);
  return { inicio, fin };
}

// Formatea un Date a "YYYY-MM-DDTHH:mm" en hora local, para precargar <input type="datetime-local">
function aInputLocal(fecha) {
  const pad = (n) => String(n).padStart(2, "0");
  return `${fecha.getFullYear()}-${pad(fecha.getMonth() + 1)}-${pad(fecha.getDate())}T${pad(fecha.getHours())}:${pad(fecha.getMinutes())}`;
}

const NUEVA_SESION_VACIA = () => ({
  pacienteSeleccionado: null,
  fisioterapeutaSeleccionado: null,
  fecha_hora_inicio: aInputLocal(new Date()),
  duracion_minutos: 45,
  notas: "",
});

export default function CalendarioPage() {
  const [vista, setVista] = useState("semana");
  const [fechaRef, setFechaRef] = useState(new Date());
  const [sesiones, setSesiones] = useState([]);
  const [pacientesMap, setPacientesMap] = useState({});
  const [dialogNueva, setDialogNueva] = useState(false);
  const [nuevaSesion, setNuevaSesion] = useState(NUEVA_SESION_VACIA());
  const [errorDialog, setErrorDialog] = useState("");

  const { inicio, fin } = useMemo(() => inicioFin(vista, fechaRef), [vista, fechaRef]);

  const cargar = async () => {
    const { data } = await api.listarSesiones({ desde: inicio.toISOString(), hasta: fin.toISOString() });
    setSesiones(data);

    const idsUnicos = [...new Set(data.map((s) => s.paciente_id))];
    const faltantes = idsUnicos.filter((id) => !pacientesMap[id]);
    if (faltantes.length > 0) {
      const resultados = await Promise.all(faltantes.map((id) => api.obtenerPaciente(id).catch(() => null)));
      const nuevoMapa = { ...pacientesMap };
      resultados.forEach((res) => { if (res?.data) nuevoMapa[res.data.id] = res.data; });
      setPacientesMap(nuevoMapa);
    }
  };

  useEffect(() => { cargar(); }, [inicio, fin]);

  const avanzar = (delta) => {
    const nueva = new Date(fechaRef);
    if (vista === "dia") nueva.setDate(nueva.getDate() + delta);
    if (vista === "semana") nueva.setDate(nueva.getDate() + delta * 7);
    if (vista === "mes") nueva.setMonth(nueva.getMonth() + delta);
    setFechaRef(nueva);
  };

  const abrirDialogNueva = () => {
    setNuevaSesion(NUEVA_SESION_VACIA());
    setErrorDialog("");
    setDialogNueva(true);
  };

  const crearSesion = async () => {
    setErrorDialog("");
    if (!nuevaSesion.pacienteSeleccionado) {
      setErrorDialog("Selecciona un paciente");
      return;
    }
    try {
      await api.crearSesion({
        paciente_id: nuevaSesion.pacienteSeleccionado.id,
        fisioterapeuta_id: nuevaSesion.fisioterapeutaSeleccionado?.id || null,
        fecha_hora_inicio: nuevaSesion.fecha_hora_inicio,
        duracion_minutos: Number(nuevaSesion.duracion_minutos),
        notas: nuevaSesion.notas,
      });
      setDialogNueva(false);
      cargar();
    } catch (err) {
      setErrorDialog(err.response?.data?.detail || "No se pudo crear la cita");
    }
  };

  const cancelar = async (sesionId) => {
    await api.cancelarSesion(sesionId);
    cargar();
  };

  const datosPaciente = (id) => {
    const p = pacientesMap[id];
    return p ? `${p.nombre} ${p.apellidos} — DNI: ${p.dni}` : `Paciente #${id}`;
  };

  const sesionesPorDia = useMemo(() => {
    const mapa = {};
    sesiones.forEach((s) => {
      const key = new Date(s.fecha_hora_inicio).toDateString();
      mapa[key] = mapa[key] || [];
      mapa[key].push(s);
    });
    return mapa;
  }, [sesiones]);

  return (
    <Box>
      <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 2 }}>
        <Typography variant="h4">Calendario de Sesiones</Typography>
        <Button variant="contained" startIcon={<AddIcon />} onClick={abrirDialogNueva}>Nueva cita</Button>
      </Box>

      <Stack direction="row" alignItems="center" spacing={2} sx={{ mb: 2 }}>
        <IconButton onClick={() => avanzar(-1)}><ChevronLeftIcon /></IconButton>
        <Typography variant="subtitle1">
          {inicio.toLocaleDateString()} – {fin.toLocaleDateString()}
        </Typography>
        <IconButton onClick={() => avanzar(1)}><ChevronRightIcon /></IconButton>

        <ToggleButtonGroup value={vista} exclusive onChange={(_, v) => v && setVista(v)} size="small" sx={{ ml: "auto" }}>
          <ToggleButton value="dia">Día</ToggleButton>
          <ToggleButton value="semana">Semana</ToggleButton>
          <ToggleButton value="mes">Mes</ToggleButton>
        </ToggleButtonGroup>
      </Stack>

      {Object.keys(sesionesPorDia).length === 0 && (
        <Paper sx={{ p: 3, textAlign: "center" }}>
          <Typography color="text.secondary">No hay sesiones programadas en este rango.</Typography>
        </Paper>
      )}

      <Stack spacing={2}>
        {Object.entries(sesionesPorDia)
          .sort(([a], [b]) => new Date(a) - new Date(b))
          .map(([dia, lista]) => (
            <Paper key={dia} sx={{ p: 2 }}>
              <Typography variant="subtitle2" sx={{ mb: 1 }}>{dia}</Typography>
              <Stack spacing={1}>
                {lista
                  .sort((a, b) => new Date(a.fecha_hora_inicio) - new Date(b.fecha_hora_inicio))
                  .map((s) => {
                    const cancelada = s.estado === "cancelada";
                    return (
                      <Box
                        key={s.id}
                        sx={{
                          display: "flex", alignItems: "center", gap: 2, p: 1, borderRadius: 1,
                          bgcolor: "background.default", opacity: cancelada ? 0.6 : 1,
                        }}
                      >
                        <Typography sx={{ width: 70, textDecoration: cancelada ? "line-through" : "none" }}>
                          {new Date(s.fecha_hora_inicio).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                        </Typography>
                        <Typography sx={{ flexGrow: 1, textDecoration: cancelada ? "line-through" : "none" }}>
                          {datosPaciente(s.paciente_id)} · {s.duracion_minutos} min {s.fisioterapeuta_id ? `· Fisio #${s.fisioterapeuta_id}` : ""}
                        </Typography>
                        <Chip size="small" label={s.estado} color={ESTADO_COLOR[s.estado] || "default"} />
                        {s.estado === "programada" && (
                          <Button size="small" color="error" onClick={() => cancelar(s.id)}>Cancelar</Button>
                        )}
                      </Box>
                    );
                  })}
              </Stack>
            </Paper>
          ))}
      </Stack>

      <Dialog open={dialogNueva} onClose={() => setDialogNueva(false)} fullWidth maxWidth="sm">
        <DialogTitle>Nueva cita</DialogTitle>
        <DialogContent>
          {errorDialog && <Alert severity="error" sx={{ mb: 1 }}>{errorDialog}</Alert>}

          <PacienteAutocomplete
            required
            value={nuevaSesion.pacienteSeleccionado}
            onChange={(p) => setNuevaSesion({ ...nuevaSesion, pacienteSeleccionado: p })}
          />
          <FisioterapeutaAutocomplete
            value={nuevaSesion.fisioterapeutaSeleccionado}
            onChange={(f) => setNuevaSesion({ ...nuevaSesion, fisioterapeutaSeleccionado: f })}
          />
          <TextField
            type="datetime-local" label="Fecha y hora" fullWidth margin="normal" InputLabelProps={{ shrink: true }}
            value={nuevaSesion.fecha_hora_inicio} onChange={(e) => setNuevaSesion({ ...nuevaSesion, fecha_hora_inicio: e.target.value })}
          />
          <TextField
            type="number" label="Duración (minutos)" fullWidth margin="normal"
            value={nuevaSesion.duracion_minutos} onChange={(e) => setNuevaSesion({ ...nuevaSesion, duracion_minutos: e.target.value })}
          />
          <TextField
            label="Notas" fullWidth multiline rows={2} margin="normal"
            value={nuevaSesion.notas} onChange={(e) => setNuevaSesion({ ...nuevaSesion, notas: e.target.value })}
          />
          <Typography variant="caption" color="text.secondary">
            Horario de apertura: L–V 08:00–13:30 y 15:00–20:30. Máximo 1 sesión/día por paciente y 4 sesiones simultáneas por fisioterapeuta.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDialogNueva(false)}>Cancelar</Button>
          <Button variant="contained" onClick={crearSesion}>Crear cita</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
