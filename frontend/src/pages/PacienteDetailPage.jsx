import { useEffect, useState } from "react";
import {
  Box, Typography, Paper, Tabs, Tab, Chip, Grid, List, ListItem, ListItemText,
  Divider, Button, TextField, Dialog, DialogTitle, DialogContent, DialogActions, IconButton,
} from "@mui/material";
import AutorenewIcon from "@mui/icons-material/Autorenew";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import AddIcon from "@mui/icons-material/Add";
import OpenInNewIcon from "@mui/icons-material/OpenInNew";
import { useParams, useNavigate } from "react-router-dom";
import * as api from "../api/endpoints";

function TabPanel({ value, index, children }) {
  return value === index ? <Box sx={{ pt: 2 }}>{children}</Box> : null;
}

export default function PacienteDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [paciente, setPaciente] = useState(null);
  const [historial, setHistorial] = useState([]);
  const [fichas, setFichas] = useState([]);
  const [tab, setTab] = useState(0);

  const [dialogNota, setDialogNota] = useState(false);
  const [nuevaNota, setNuevaNota] = useState("");

  const [dialogNuevaFicha, setDialogNuevaFicha] = useState(false);
  const [nuevaFicha, setNuevaFicha] = useState({ diagnostico: "", objetivos: "", sesiones_previstas: 10 });

  const [dialogRenovar, setDialogRenovar] = useState(null);
  const [sesionesAdicionales, setSesionesAdicionales] = useState(1);

  const [dialogCerrar, setDialogCerrar] = useState(null);
  const [resultado, setResultado] = useState("");
  const [motivoCierre, setMotivoCierre] = useState("");

  const cargarTodo = async () => {
    const [pRes, hRes, fRes] = await Promise.all([
      api.obtenerPaciente(id),
      api.listarHistorialPaciente(id),
      api.listarFichas({ paciente_id: id }),
    ]);
    setPaciente(pRes.data);
    setHistorial(hRes.data);
    setFichas(fRes.data);
  };

  useEffect(() => { cargarTodo(); }, [id]);

  const guardarNota = async () => {
    await api.crearEventoHistorial({ paciente_id: Number(id), tipo_evento: "nota", nota_clinica: nuevaNota });
    setDialogNota(false);
    setNuevaNota("");
    cargarTodo();
  };

  const crearFicha = async () => {
    await api.crearFicha({
      paciente_id: Number(id),
      diagnostico: nuevaFicha.diagnostico,
      objetivos: nuevaFicha.objetivos,
      sesiones_previstas: Number(nuevaFicha.sesiones_previstas),
    });
    setDialogNuevaFicha(false);
    setNuevaFicha({ diagnostico: "", objetivos: "", sesiones_previstas: 10 });
    cargarTodo();
  };

  const confirmarRenovar = async () => {
    await api.renovarFicha(dialogRenovar.id, { sesiones_adicionales: Number(sesionesAdicionales) });
    setDialogRenovar(null);
    cargarTodo();
  };

  const confirmarCerrar = async () => {
    await api.cerrarFicha(dialogCerrar.id, { resultado, motivo_cierre: motivoCierre });
    setDialogCerrar(null);
    setResultado(""); setMotivoCierre("");
    cargarTodo();
  };

  if (!paciente) return <Typography>Cargando...</Typography>;

  return (
    <Box>
      <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 2 }}>
        <Box>
          <Typography variant="h4">{paciente.nombre} {paciente.apellidos}</Typography>
          <Typography variant="body2" color="text.secondary">
            ID Paciente: <b>{paciente.id}</b> · DNI: {paciente.dni} · Nacido: {paciente.fecha_nacimiento}
          </Typography>
        </Box>
        <Chip label={paciente.activo ? "Activo" : "Baja"} color={paciente.activo ? "success" : "default"} />
      </Box>

      <Paper>
        <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ px: 2 }}>
          <Tab label="Datos generales" />
          <Tab label="Historial clínico" />
          <Tab label={`Fichas de tratamiento (${fichas.length})`} />
        </Tabs>

        <Box sx={{ p: 3 }}>
          <TabPanel value={tab} index={0}>
            <Grid container spacing={2}>
              <Grid item xs={12} sm={6}><Typography><b>ID Paciente:</b> {paciente.id}</Typography></Grid>
              <Grid item xs={12} sm={6}><Typography><b>Teléfono:</b> {paciente.telefono || "-"}</Typography></Grid>
              <Grid item xs={12} sm={6}><Typography><b>Email:</b> {paciente.email || "-"}</Typography></Grid>
              <Grid item xs={12} sm={6}><Typography><b>Fisioterapeuta ID:</b> {paciente.fisioterapeuta_id || "-"}</Typography></Grid>
              <Grid item xs={12}><Typography><b>Dirección:</b> {paciente.direccion || "-"}</Typography></Grid>
              <Grid item xs={12}><Typography><b>Alergias:</b> {paciente.alergias || "Ninguna registrada"}</Typography></Grid>
              <Grid item xs={12}><Typography><b>Patologías previas:</b> {paciente.patologias_previas || "Ninguna registrada"}</Typography></Grid>
              <Grid item xs={12}><Typography><b>Medicación:</b> {paciente.medicacion || "Ninguna registrada"}</Typography></Grid>
            </Grid>
          </TabPanel>

          <TabPanel value={tab} index={1}>
            <Button variant="contained" size="small" sx={{ mb: 2 }} onClick={() => setDialogNota(true)}>
              + Añadir nota clínica
            </Button>
            <List>
              {historial.map((h) => (
                <Box key={h.id}>
                  <ListItem alignItems="flex-start">
                    <ListItemText
                      primary={`[${h.tipo_evento}] ${new Date(h.fecha_evento).toLocaleString()}`}
                      secondary={h.nota_clinica}
                    />
                  </ListItem>
                  <Divider component="li" />
                </Box>
              ))}
              {historial.length === 0 && <Typography color="text.secondary">Sin eventos registrados todavía.</Typography>}
            </List>
          </TabPanel>

          <TabPanel value={tab} index={2}>
            <Box sx={{ display: "flex", justifyContent: "space-between", mb: 2 }}>
              <Button
                size="small" startIcon={<OpenInNewIcon />}
                onClick={() => navigate(`/fichas?paciente_id=${id}`)}
              >
                Ver en módulo de Fichas
              </Button>
              <Button variant="contained" size="small" startIcon={<AddIcon />} onClick={() => setDialogNuevaFicha(true)}>
                Nueva ficha
              </Button>
            </Box>

            <List>
              {fichas.map((f) => (
                <Box key={f.id}>
                  <ListItem
                    alignItems="flex-start"
                    secondaryAction={
                      f.estado === "abierta" && (
                        <>
                          <IconButton edge="end" title="Renovar" onClick={() => setDialogRenovar(f)}>
                            <AutorenewIcon fontSize="small" />
                          </IconButton>
                          <IconButton edge="end" title="Cerrar" color="error" onClick={() => setDialogCerrar(f)}>
                            <CheckCircleIcon fontSize="small" />
                          </IconButton>
                        </>
                      )
                    }
                  >
                    <ListItemText
                      primary={
                        <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                          <Typography fontWeight={600}>{f.diagnostico}</Typography>
                          <Chip size="small" label={f.estado} color={f.estado === "abierta" ? "success" : "default"} />
                        </Box>
                      }
                      secondary={`Sesiones: ${f.sesiones_realizadas}/${f.sesiones_previstas} · Inicio: ${f.fecha_inicio} · Objetivos: ${f.objetivos}`}
                    />
                  </ListItem>
                  <Divider component="li" />
                </Box>
              ))}
              {fichas.length === 0 && <Typography color="text.secondary">Este paciente no tiene fichas de tratamiento.</Typography>}
            </List>
          </TabPanel>
        </Box>
      </Paper>

      {/* Nueva nota clínica */}
      <Dialog open={dialogNota} onClose={() => setDialogNota(false)} fullWidth maxWidth="sm">
        <DialogTitle>Nueva nota clínica</DialogTitle>
        <DialogContent>
          <TextField
            label="Nota" fullWidth multiline rows={4} margin="normal" autoFocus
            value={nuevaNota} onChange={(e) => setNuevaNota(e.target.value)}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDialogNota(false)}>Cancelar</Button>
          <Button variant="contained" onClick={guardarNota} disabled={!nuevaNota}>Guardar</Button>
        </DialogActions>
      </Dialog>

      {/* Nueva ficha de tratamiento (paciente ya conocido por el contexto) */}
      <Dialog open={dialogNuevaFicha} onClose={() => setDialogNuevaFicha(false)} fullWidth maxWidth="sm">
        <DialogTitle>Nueva ficha de tratamiento para {paciente.nombre} {paciente.apellidos}</DialogTitle>
        <DialogContent>
          <TextField
            label="Diagnóstico" fullWidth margin="normal" autoFocus
            value={nuevaFicha.diagnostico} onChange={(e) => setNuevaFicha({ ...nuevaFicha, diagnostico: e.target.value })}
          />
          <TextField
            label="Objetivos" fullWidth multiline rows={2} margin="normal"
            value={nuevaFicha.objetivos} onChange={(e) => setNuevaFicha({ ...nuevaFicha, objetivos: e.target.value })}
          />
          <TextField
            type="number" label="Sesiones previstas" fullWidth margin="normal"
            value={nuevaFicha.sesiones_previstas} onChange={(e) => setNuevaFicha({ ...nuevaFicha, sesiones_previstas: e.target.value })}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDialogNuevaFicha(false)}>Cancelar</Button>
          <Button variant="contained" onClick={crearFicha} disabled={!nuevaFicha.diagnostico || !nuevaFicha.objetivos}>
            Crear ficha
          </Button>
        </DialogActions>
      </Dialog>

      {/* Renovar ficha */}
      <Dialog open={!!dialogRenovar} onClose={() => setDialogRenovar(null)}>
        <DialogTitle>Renovar ficha #{dialogRenovar?.id}</DialogTitle>
        <DialogContent>
          <TextField
            type="number" label="Sesiones adicionales" fullWidth margin="normal"
            value={sesionesAdicionales} onChange={(e) => setSesionesAdicionales(e.target.value)}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDialogRenovar(null)}>Cancelar</Button>
          <Button variant="contained" onClick={confirmarRenovar}>Renovar</Button>
        </DialogActions>
      </Dialog>

      {/* Cerrar ficha */}
      <Dialog open={!!dialogCerrar} onClose={() => setDialogCerrar(null)} fullWidth maxWidth="sm">
        <DialogTitle>Cerrar ficha #{dialogCerrar?.id}</DialogTitle>
        <DialogContent>
          <TextField label="Resultado" fullWidth multiline rows={2} margin="normal" value={resultado} onChange={(e) => setResultado(e.target.value)} />
          <TextField label="Motivo del cierre" fullWidth multiline rows={2} margin="normal" value={motivoCierre} onChange={(e) => setMotivoCierre(e.target.value)} />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDialogCerrar(null)}>Cancelar</Button>
          <Button color="error" variant="contained" onClick={confirmarCerrar} disabled={!resultado || !motivoCierre}>Cerrar ficha</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
