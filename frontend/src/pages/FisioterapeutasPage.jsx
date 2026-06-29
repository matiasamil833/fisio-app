import { useEffect, useState } from "react";
import {
  Box, Typography, Button, Paper, Table, TableHead, TableRow, TableCell, TableBody,
  Chip, IconButton, Dialog, DialogTitle, DialogContent, DialogActions, TextField, Alert,
} from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import EditIcon from "@mui/icons-material/Edit";
import ToggleOnIcon from "@mui/icons-material/ToggleOn";
import ToggleOffIcon from "@mui/icons-material/ToggleOff";
import * as api from "../api/endpoints";

const CAMPOS_INICIALES = { nombre: "", apellidos: "", email: "", password: "" };

export default function FisioterapeutasPage() {
  const [fisios, setFisios] = useState([]);
  const [dialogForm, setDialogForm] = useState(false);
  const [editandoId, setEditandoId] = useState(null);
  const [form, setForm] = useState(CAMPOS_INICIALES);
  const [error, setError] = useState("");

  const cargar = async () => {
    const { data } = await api.listarUsuarios({ rol: "fisioterapeuta" });
    setFisios(data);
  };

  useEffect(() => { cargar(); }, []);

  const abrirNuevo = () => {
    setEditandoId(null);
    setForm(CAMPOS_INICIALES);
    setError("");
    setDialogForm(true);
  };

  const abrirEditar = (f) => {
    setEditandoId(f.id);
    setForm({ nombre: f.nombre, apellidos: f.apellidos, email: f.email, password: "" });
    setError("");
    setDialogForm(true);
  };

  const guardar = async () => {
    setError("");
    try {
      if (editandoId) {
        await api.actualizarUsuario(editandoId, { nombre: form.nombre, apellidos: form.apellidos });
      } else {
        await api.crearUsuario({ ...form, rol: "fisioterapeuta" });
      }
      setDialogForm(false);
      cargar();
    } catch (err) {
      setError(err.response?.data?.detail || "Error al guardar el fisioterapeuta");
    }
  };

  const toggleActivo = async (f) => {
    if (f.activo) {
      await api.desactivarUsuario(f.id);
    } else {
      await api.activarUsuario(f.id);
    }
    cargar();
  };

  return (
    <Box>
      <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 3 }}>
        <Typography variant="h4">Fisioterapeutas</Typography>
        <Button variant="contained" startIcon={<AddIcon />} onClick={abrirNuevo}>Nuevo fisioterapeuta</Button>
      </Box>

      <Paper>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>ID</TableCell>
              <TableCell>Nombre</TableCell>
              <TableCell>Email</TableCell>
              <TableCell>Estado</TableCell>
              <TableCell align="right">Acciones</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {fisios.map((f) => (
              <TableRow key={f.id} hover>
                <TableCell>{f.id}</TableCell>
                <TableCell>{f.nombre} {f.apellidos}</TableCell>
                <TableCell>{f.email}</TableCell>
                <TableCell>
                  <Chip size="small" label={f.activo ? "Activo" : "Deshabilitado"} color={f.activo ? "success" : "default"} />
                </TableCell>
                <TableCell align="right">
                  <IconButton onClick={() => abrirEditar(f)} title="Editar">
                    <EditIcon fontSize="small" />
                  </IconButton>
                  <IconButton onClick={() => toggleActivo(f)} title={f.activo ? "Deshabilitar acceso" : "Activar acceso"} color={f.activo ? "warning" : "success"}>
                    {f.activo ? <ToggleOffIcon /> : <ToggleOnIcon />}
                  </IconButton>
                </TableCell>
              </TableRow>
            ))}
            {fisios.length === 0 && (
              <TableRow><TableCell colSpan={5} align="center">No hay fisioterapeutas registrados</TableCell></TableRow>
            )}
          </TableBody>
        </Table>
      </Paper>

      <Dialog open={dialogForm} onClose={() => setDialogForm(false)} fullWidth maxWidth="sm">
        <DialogTitle>{editandoId ? "Editar fisioterapeuta" : "Nuevo fisioterapeuta"}</DialogTitle>
        <DialogContent>
          {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
          <TextField label="Nombre" fullWidth margin="normal" value={form.nombre} onChange={(e) => setForm({ ...form, nombre: e.target.value })} />
          <TextField label="Apellidos" fullWidth margin="normal" value={form.apellidos} onChange={(e) => setForm({ ...form, apellidos: e.target.value })} />
          <TextField label="Email" type="email" fullWidth margin="normal" disabled={!!editandoId} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          {!editandoId && (
            <TextField label="Contraseña inicial" type="password" fullWidth margin="normal" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDialogForm(false)}>Cancelar</Button>
          <Button variant="contained" onClick={guardar} disabled={!form.nombre || !form.apellidos || (!editandoId && (!form.email || !form.password))}>
            Guardar
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
