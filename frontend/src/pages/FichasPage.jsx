import { useEffect, useState } from "react";
import {
  Box, Typography, Button, Paper, Table, TableHead, TableRow, TableCell, TableBody,
  Chip, IconButton, Dialog, DialogTitle, DialogContent, DialogActions, TextField,
} from "@mui/material";
import AutorenewIcon from "@mui/icons-material/Autorenew";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import AddIcon from "@mui/icons-material/Add";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import { useSearchParams, useNavigate } from "react-router-dom";
import * as api from "../api/endpoints";
import PacienteAutocomplete from "../components/PacienteAutocomplete";

export default function FichasPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const pacienteIdFiltro = searchParams.get("paciente_id");

  const [fichas, setFichas] = useState([]);
  const [pacientesMap, setPacientesMap] = useState({}); // id -> {nombre, apellidos, dni}
  const [pacienteFiltroInfo, setPacienteFiltroInfo] = useState(null);

  const [dialogRenovar, setDialogRenovar] = useState(null);
  const [dialogCerrar, setDialogCerrar] = useState(null);
  const [dialogNueva, setDialogNueva] = useState(false);

  const [sesionesAdicionales, setSesionesAdicionales] = useState(1);
  const [resultado, setResultado] = useState("");
  const [motivoCierre, setMotivoCierre] = useState("");
  const [nuevaFicha, setNuevaFicha] = useState({ pacienteSeleccionado: null, diagnostico: "", objetivos: "", sesiones_previstas: 10 });

  const cargar = async () => {
    const params = pacienteIdFiltro ? { paciente_id: pacienteIdFiltro } : {};
    const { data } = await api.listarFichas(params);
    setFichas(data);

    // Enriquecer con nombre/DNI de cada paciente involucrado
    const idsUnicos = [...new Set(data.map((f) => f.paciente_id))];
    const faltantes = idsUnicos.filter((id) => !pacientesMap[id]);
    if (faltantes.length > 0) {
      const resultados = await Promise.all(faltantes.map((id) => api.obtenerPaciente(id).catch(() => null)));
      const nuevoMapa = { ...pacientesMap };
      resultados.forEach((res) => {
        if (res?.data) nuevoMapa[res.data.id] = res.data;
      });
      setPacientesMap(nuevoMapa);
    }
  };

  useEffect(() => { cargar(); }, [pacienteIdFiltro]);

  useEffect(() => {
    if (pacienteIdFiltro) {
      api.obtenerPaciente(pacienteIdFiltro).then(({ data }) => setPacienteFiltroInfo(data));
      setNuevaFicha((prev) => ({ ...prev, pacienteSeleccionado: null }));
    } else {
      setPacienteFiltroInfo(null);
    }
  }, [pacienteIdFiltro]);

  const confirmarRenovar = async () => {
    await api.renovarFicha(dialogRenovar.id, { sesiones_adicionales: Number(sesionesAdicionales) });
    setDialogRenovar(null);
    cargar();
  };

  const confirmarCerrar = async () => {
    await api.cerrarFicha(dialogCerrar.id, { resultado, motivo_cierre: motivoCierre });
    setDialogCerrar(null);
    setResultado(""); setMotivoCierre("");
    cargar();
  };

  const abrirDialogNueva = () => {
    setNuevaFicha({
      pacienteSeleccionado: pacienteFiltroInfo || null,
      diagnostico: "",
      objetivos: "",
      sesiones_previstas: 10,
    });
    setDialogNueva(true);
  };

  const crearFicha = async () => {
    if (!nuevaFicha.pacienteSeleccionado) return;
    await api.crearFicha({
      paciente_id: nuevaFicha.pacienteSeleccionado.id,
      diagnostico: nuevaFicha.diagnostico,
      objetivos: nuevaFicha.objetivos,
      sesiones_previstas: Number(nuevaFicha.sesiones_previstas),
    });
    setDialogNueva(false);
    cargar();
  };

  const nombrePaciente = (id) => {
    const p = pacientesMap[id];
    return p ? `${p.nombre} ${p.apellidos}` : `#${id}`;
  };
  const dniPaciente = (id) => pacientesMap[id]?.dni || "-";

  return (
    <Box>
      <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 3 }}>
        <Box>
          {pacienteIdFiltro && (
            <Button startIcon={<ArrowBackIcon />} size="small" onClick={() => navigate(`/pacientes/${pacienteIdFiltro}`)} sx={{ mb: 1 }}>
              Volver al paciente
            </Button>
          )}
          <Typography variant="h4">
            Fichas de Tratamiento
            {pacienteFiltroInfo && (
              <Typography variant="subtitle1" color="text.secondary">
                Filtrado por: {pacienteFiltroInfo.nombre} {pacienteFiltroInfo.apellidos} (DNI: {pacienteFiltroInfo.dni})
              </Typography>
            )}
          </Typography>
        </Box>
        <Button variant="contained" startIcon={<AddIcon />} onClick={abrirDialogNueva}>Nueva ficha</Button>
      </Box>

      <Paper>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>Paciente</TableCell>
              <TableCell>DNI</TableCell>
              <TableCell>Diagnóstico</TableCell>
              <TableCell>Sesiones</TableCell>
              <TableCell>Estado</TableCell>
              <TableCell align="right">Acciones</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {fichas.map((f) => (
              <TableRow key={f.id} hover>
                <TableCell>
                  <Button size="small" onClick={() => navigate(`/pacientes/${f.paciente_id}`)}>
                    {nombrePaciente(f.paciente_id)}
                  </Button>
                </TableCell>
                <TableCell>{dniPaciente(f.paciente_id)}</TableCell>
                <TableCell>{f.diagnostico}</TableCell>
                <TableCell>{f.sesiones_realizadas}/{f.sesiones_previstas}</TableCell>
                <TableCell><Chip size="small" label={f.estado} color={f.estado === "abierta" ? "success" : "default"} /></TableCell>
                <TableCell align="right">
                  {f.estado === "abierta" && (
                    <>
                      <IconButton onClick={() => setDialogRenovar(f)} title="Renovar"><AutorenewIcon fontSize="small" /></IconButton>
                      <IconButton onClick={() => setDialogCerrar(f)} title="Cerrar" color="error"><CheckCircleIcon fontSize="small" /></IconButton>
                    </>
                  )}
                </TableCell>
              </TableRow>
            ))}
            {fichas.length === 0 && (
              <TableRow><TableCell colSpan={6} align="center">No hay fichas de tratamiento registradas</TableCell></TableRow>
            )}
          </TableBody>
        </Table>
      </Paper>

      {/* Dialog Renovar */}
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

      {/* Dialog Cerrar */}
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

      {/* Dialog Nueva ficha */}
      <Dialog open={dialogNueva} onClose={() => setDialogNueva(false)} fullWidth maxWidth="sm">
        <DialogTitle>Nueva ficha de tratamiento</DialogTitle>
        <DialogContent>
          <PacienteAutocomplete
            required
            value={nuevaFicha.pacienteSeleccionado}
            onChange={(p) => setNuevaFicha({ ...nuevaFicha, pacienteSeleccionado: p })}
            disabled={!!pacienteFiltroInfo}
          />
          <TextField label="Diagnóstico" fullWidth margin="normal" value={nuevaFicha.diagnostico} onChange={(e) => setNuevaFicha({ ...nuevaFicha, diagnostico: e.target.value })} />
          <TextField label="Objetivos" fullWidth multiline rows={2} margin="normal" value={nuevaFicha.objetivos} onChange={(e) => setNuevaFicha({ ...nuevaFicha, objetivos: e.target.value })} />
          <TextField type="number" label="Sesiones previstas" fullWidth margin="normal" value={nuevaFicha.sesiones_previstas} onChange={(e) => setNuevaFicha({ ...nuevaFicha, sesiones_previstas: e.target.value })} />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDialogNueva(false)}>Cancelar</Button>
          <Button variant="contained" onClick={crearFicha} disabled={!nuevaFicha.pacienteSeleccionado || !nuevaFicha.diagnostico || !nuevaFicha.objetivos}>
            Crear
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
