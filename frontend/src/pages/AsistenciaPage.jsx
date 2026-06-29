import { useEffect, useState } from "react";
import {
  Box, Typography, Paper, Table, TableHead, TableRow, TableCell, TableBody,
  Select, MenuItem, TextField, Button, Chip, Alert,
} from "@mui/material";
import * as api from "../api/endpoints";

const OPCIONES_ESTADO = [
  { value: "asistio", label: "Asistió", color: "success" },
  { value: "no_asistio", label: "No asistió", color: "error" },
  { value: "cancelo", label: "Canceló", color: "default" },
];

export default function AsistenciaPage() {
  const [sesiones, setSesiones] = useState([]);
  const [asistenciasPorSesion, setAsistenciasPorSesion] = useState({}); // sesionId -> asistencia ya registrada
  const [registros, setRegistros] = useState({}); // sesionId -> {estado, hora_entrada, hora_salida, observaciones}
  const [errores, setErrores] = useState({}); // sesionId -> mensaje de error

  const cargar = async () => {
    const hoy = new Date();
    const inicio = new Date(hoy.setHours(0, 0, 0, 0)).toISOString();
    const fin = new Date(hoy.setHours(23, 59, 59, 999)).toISOString();
    const { data } = await api.listarSesiones({ desde: inicio, hasta: fin });
    setSesiones(data);

    const { data: asistencias } = await api.listarAsistencias();
    const mapa = {};
    asistencias.forEach((a) => { mapa[a.sesion_id] = a; });
    setAsistenciasPorSesion(mapa);
  };

  useEffect(() => { cargar(); }, []);

  const actualizarCampo = (sesionId, campo, valor) => {
    setErrores((prev) => ({ ...prev, [sesionId]: null }));
    setRegistros((prev) => {
      const actual = prev[sesionId] || { estado: "asistio" };
      const actualizado = { ...actual, [campo]: valor };
      // Si el estado cambia a algo distinto de "asistió", las horas se limpian (no se informan)
      if (campo === "estado" && valor !== "asistio") {
        actualizado.hora_entrada = "";
        actualizado.hora_salida = "";
      }
      return { ...prev, [sesionId]: actualizado };
    });
  };

  const fichar = async (sesionId) => {
    const datos = registros[sesionId] || { estado: "asistio" };
    const estado = datos.estado || "asistio";

    if (estado === "asistio" && (!datos.hora_entrada || !datos.hora_salida)) {
      setErrores((prev) => ({ ...prev, [sesionId]: "La hora de entrada y de salida son obligatorias cuando el estado es 'Asistió'" }));
      return;
    }

    try {
      await api.ficharAsistencia({
        sesion_id: sesionId,
        estado,
        hora_entrada: estado === "asistio" ? datos.hora_entrada : null,
        hora_salida: estado === "asistio" ? datos.hora_salida : null,
        observaciones: datos.observaciones || null,
      });
      cargar();
    } catch (err) {
      setErrores((prev) => ({ ...prev, [sesionId]: err.response?.data?.detail || "No se pudo registrar la asistencia" }));
    }
  };

  return (
    <Box>
      <Typography variant="h4" gutterBottom>Control de Asistencia — Hoy</Typography>

      <Paper>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>Hora cita</TableCell>
              <TableCell>Paciente</TableCell>
              <TableCell>Estado sesión</TableCell>
              <TableCell>Estado asistencia</TableCell>
              <TableCell>Hora entrada</TableCell>
              <TableCell>Hora salida</TableCell>
              <TableCell>Observaciones</TableCell>
              <TableCell align="right">Acción</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {sesiones.map((s) => {
              const asistenciaRegistrada = asistenciasPorSesion[s.id];
              const datos = registros[s.id] || { estado: "asistio" };
              const bloqueado = !!asistenciaRegistrada;
              const esAsistio = (bloqueado ? asistenciaRegistrada.estado : datos.estado) === "asistio";

              return (
                <TableRow key={s.id} hover>
                  <TableCell>{new Date(s.fecha_hora_inicio).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</TableCell>
                  <TableCell>#{s.paciente_id}</TableCell>
                  <TableCell><Chip size="small" label={s.estado} /></TableCell>

                  <TableCell>
                    {bloqueado ? (
                      <Chip size="small" label={OPCIONES_ESTADO.find((o) => o.value === asistenciaRegistrada.estado)?.label} />
                    ) : (
                      <Select
                        size="small" value={datos.estado || "asistio"}
                        onChange={(e) => actualizarCampo(s.id, "estado", e.target.value)}
                      >
                        {OPCIONES_ESTADO.map((o) => <MenuItem key={o.value} value={o.value}>{o.label}</MenuItem>)}
                      </Select>
                    )}
                  </TableCell>

                  <TableCell>
                    {bloqueado ? (
                      <Typography variant="body2">{asistenciaRegistrada.hora_entrada || "—"}</Typography>
                    ) : (
                      <TextField
                        type="time" size="small" disabled={!esAsistio}
                        value={datos.hora_entrada || ""}
                        onChange={(e) => actualizarCampo(s.id, "hora_entrada", e.target.value)}
                      />
                    )}
                  </TableCell>

                  <TableCell>
                    {bloqueado ? (
                      <Typography variant="body2">{asistenciaRegistrada.hora_salida || "—"}</Typography>
                    ) : (
                      <TextField
                        type="time" size="small" disabled={!esAsistio}
                        value={datos.hora_salida || ""}
                        onChange={(e) => actualizarCampo(s.id, "hora_salida", e.target.value)}
                      />
                    )}
                  </TableCell>

                  <TableCell>
                    {bloqueado ? (
                      <Typography variant="body2">{asistenciaRegistrada.observaciones || "—"}</Typography>
                    ) : (
                      <TextField
                        size="small" placeholder="Observaciones"
                        value={datos.observaciones || ""}
                        onChange={(e) => actualizarCampo(s.id, "observaciones", e.target.value)}
                      />
                    )}
                    {errores[s.id] && (
                      <Alert severity="error" sx={{ mt: 1, py: 0 }}>{errores[s.id]}</Alert>
                    )}
                  </TableCell>

                  <TableCell align="right">
                    <Button size="small" variant="contained" disabled={bloqueado} onClick={() => fichar(s.id)}>
                      {bloqueado ? "Fichado" : "Fichar"}
                    </Button>
                  </TableCell>
                </TableRow>
              );
            })}
            {sesiones.length === 0 && (
              <TableRow><TableCell colSpan={8} align="center">No hay sesiones programadas para hoy</TableCell></TableRow>
            )}
          </TableBody>
        </Table>
      </Paper>
    </Box>
  );
}
