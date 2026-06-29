import { useEffect, useState } from "react";
import {
  Box, Typography, Button, TextField, Table, TableHead, TableRow, TableCell,
  TableBody, Paper, Chip, IconButton, InputAdornment, Dialog, DialogTitle,
  DialogContent, DialogActions, TextField as MTextField,
} from "@mui/material";
import SearchIcon from "@mui/icons-material/Search";
import AddIcon from "@mui/icons-material/Add";
import VisibilityIcon from "@mui/icons-material/Visibility";
import EditIcon from "@mui/icons-material/Edit";
import PersonOffIcon from "@mui/icons-material/PersonOff";
import { useNavigate } from "react-router-dom";
import { usePacienteStore } from "../store/pacienteStore";

export default function PacientesListPage() {
  const navigate = useNavigate();
  const { pacientes, cargarPacientes, bajaPaciente } = usePacienteStore();
  const [busqueda, setBusqueda] = useState("");
  const [dialogBaja, setDialogBaja] = useState(null);
  const [motivoBaja, setMotivoBaja] = useState("");

  useEffect(() => {
    cargarPacientes({ activo: true });
  }, []);

  const handleBuscar = (e) => {
    const valor = e.target.value;
    setBusqueda(valor);
    cargarPacientes({ activo: true, buscar: valor || undefined });
  };

  const confirmarBaja = async () => {
    await bajaPaciente(dialogBaja.id, { motivo_baja: motivoBaja });
    setDialogBaja(null);
    setMotivoBaja("");
  };

  return (
    <Box>
      <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 3 }}>
        <Typography variant="h4">Pacientes</Typography>
        <Button variant="contained" startIcon={<AddIcon />} onClick={() => navigate("/pacientes/nuevo")}>
          Nuevo paciente
        </Button>
      </Box>

      <TextField
        fullWidth
        placeholder="Buscar por nombre, apellidos o DNI..."
        value={busqueda}
        onChange={handleBuscar}
        sx={{ mb: 2 }}
        InputProps={{ startAdornment: <InputAdornment position="start"><SearchIcon /></InputAdornment> }}
      />

      <Paper>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>Nombre</TableCell>
              <TableCell>DNI</TableCell>
              <TableCell>Teléfono</TableCell>
              <TableCell>Fisioterapeuta</TableCell>
              <TableCell>Estado</TableCell>
              <TableCell align="right">Acciones</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {pacientes.map((p) => (
              <TableRow key={p.id} hover>
                <TableCell>{p.nombre} {p.apellidos}</TableCell>
                <TableCell>{p.dni}</TableCell>
                <TableCell>{p.telefono || "-"}</TableCell>
                <TableCell>{p.fisioterapeuta_id ? `#${p.fisioterapeuta_id}` : "-"}</TableCell>
                <TableCell>
                  <Chip label={p.activo ? "Activo" : "Baja"} color={p.activo ? "success" : "default"} size="small" />
                </TableCell>
                <TableCell align="right">
                  <IconButton onClick={() => navigate(`/pacientes/${p.id}`)} title="Ver ficha">
                    <VisibilityIcon fontSize="small" />
                  </IconButton>
                  <IconButton onClick={() => navigate(`/pacientes/${p.id}/editar`)} title="Editar">
                    <EditIcon fontSize="small" />
                  </IconButton>
                  <IconButton onClick={() => setDialogBaja(p)} title="Dar de baja" color="error">
                    <PersonOffIcon fontSize="small" />
                  </IconButton>
                </TableCell>
              </TableRow>
            ))}
            {pacientes.length === 0 && (
              <TableRow><TableCell colSpan={6} align="center">No hay pacientes que coincidan con la búsqueda</TableCell></TableRow>
            )}
          </TableBody>
        </Table>
      </Paper>

      <Dialog open={!!dialogBaja} onClose={() => setDialogBaja(null)} fullWidth maxWidth="sm">
        <DialogTitle>Dar de baja a {dialogBaja?.nombre} {dialogBaja?.apellidos}</DialogTitle>
        <DialogContent>
          <MTextField
            label="Motivo de la baja" fullWidth multiline rows={3} margin="normal"
            value={motivoBaja} onChange={(e) => setMotivoBaja(e.target.value)}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDialogBaja(null)}>Cancelar</Button>
          <Button color="error" variant="contained" onClick={confirmarBaja} disabled={!motivoBaja}>
            Confirmar baja
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
