import { useEffect, useState } from "react";
import { Grid, Paper, Typography, Box, Skeleton } from "@mui/material";
import PeopleIcon from "@mui/icons-material/People";
import AssignmentIcon from "@mui/icons-material/Assignment";
import EventAvailableIcon from "@mui/icons-material/EventAvailable";
import FactCheckIcon from "@mui/icons-material/FactCheck";
import * as api from "../api/endpoints";
import { useAuthStore } from "../store/authStore";

function KpiCard({ icon, label, value, color, loading }) {
  return (
    <Paper sx={{ p: 2, display: "flex", alignItems: "center", gap: 2 }}>
      <Box
        sx={{
          width: 48, height: 48, borderRadius: 2, display: "flex",
          alignItems: "center", justifyContent: "center",
          bgcolor: `${color}.light`, color: `${color}.dark`,
        }}
      >
        {icon}
      </Box>
      <Box>
        <Typography variant="body2" color="text.secondary">{label}</Typography>
        {loading ? <Skeleton width={50} height={32} /> : <Typography variant="h5">{value}</Typography>}
      </Box>
    </Paper>
  );
}

export default function DashboardPage() {
  const user = useAuthStore((s) => s.user);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const cargar = async () => {
      try {
        const hoy = new Date();
        const inicioDia = new Date(hoy.setHours(0, 0, 0, 0)).toISOString();
        const finDia = new Date(hoy.setHours(23, 59, 59, 999)).toISOString();

        const [pacientesRes, fichasRes, sesionesHoyRes] = await Promise.all([
          api.listarPacientes({ activo: true }),
          api.listarFichas({ estado: "abierta" }),
          api.listarSesiones({ desde: inicioDia, hasta: finDia }),
        ]);

        setStats({
          pacientesActivos: pacientesRes.data.length,
          fichasAbiertas: fichasRes.data.length,
          sesionesHoy: sesionesHoyRes.data.length,
          sesionesRealizadasHoy: sesionesHoyRes.data.filter((s) => s.estado === "realizada").length,
        });
      } finally {
        setLoading(false);
      }
    };
    cargar();
  }, []);

  return (
    <Box>
      <Typography variant="h4" gutterBottom>
        Hola, {user?.nombre} 👋
      </Typography>
      <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
        Resumen general del centro de fisioterapia
      </Typography>

      <Grid container spacing={2}>
        <Grid item xs={12} sm={6} md={3}>
          <KpiCard icon={<PeopleIcon />} label="Pacientes activos" value={stats?.pacientesActivos} color="primary" loading={loading} />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <KpiCard icon={<AssignmentIcon />} label="Fichas abiertas" value={stats?.fichasAbiertas} color="secondary" loading={loading} />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <KpiCard icon={<EventAvailableIcon />} label="Sesiones de hoy" value={stats?.sesionesHoy} color="warning" loading={loading} />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <KpiCard icon={<FactCheckIcon />} label="Realizadas hoy" value={stats?.sesionesRealizadasHoy} color="success" loading={loading} />
        </Grid>
      </Grid>
    </Box>
  );
}
