import { useState } from "react";
import {
  AppBar, Toolbar, Typography, Drawer, List, ListItemButton, ListItemIcon,
  ListItemText, Box, IconButton, Avatar, Menu, MenuItem, Divider,
} from "@mui/material";
import MenuIcon from "@mui/icons-material/Menu";
import DashboardIcon from "@mui/icons-material/Dashboard";
import PeopleIcon from "@mui/icons-material/People";
import AssignmentIcon from "@mui/icons-material/Assignment";
import CalendarMonthIcon from "@mui/icons-material/CalendarMonth";
import FactCheckIcon from "@mui/icons-material/FactCheck";
import LogoutIcon from "@mui/icons-material/Logout";
import LocalHospitalIcon from "@mui/icons-material/LocalHospital";
import { useNavigate, useLocation, Outlet } from "react-router-dom";
import { useAuthStore } from "../store/authStore";

const DRAWER_WIDTH = 240;

const MENU_ITEMS = [
  { label: "Dashboard", icon: <DashboardIcon />, path: "/dashboard", roles: ["administrador", "fisioterapeuta", "recepcion"] },
  { label: "Pacientes", icon: <PeopleIcon />, path: "/pacientes", roles: ["administrador", "fisioterapeuta", "recepcion"] },
  { label: "Fichas de Tratamiento", icon: <AssignmentIcon />, path: "/fichas", roles: ["administrador", "fisioterapeuta"] },
  { label: "Calendario", icon: <CalendarMonthIcon />, path: "/calendario", roles: ["administrador", "fisioterapeuta", "recepcion"] },
  { label: "Asistencia", icon: <FactCheckIcon />, path: "/asistencia", roles: ["administrador", "fisioterapeuta", "recepcion"] },
  { label: "Fisioterapeutas", icon: <LocalHospitalIcon />, path: "/fisioterapeutas", roles: ["administrador"] },
];

export default function MainLayout() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout } = useAuthStore();
  const [anchorEl, setAnchorEl] = useState(null);

  const itemsVisibles = MENU_ITEMS.filter((item) => item.roles.includes(user?.rol));

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <Box sx={{ display: "flex" }}>
      <AppBar position="fixed" sx={{ zIndex: (t) => t.zIndex.drawer + 1 }}>
        <Toolbar sx={{ justifyContent: "space-between" }}>
          <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
            <IconButton color="inherit" edge="start" sx={{ display: { sm: "none" } }}>
              <MenuIcon />
            </IconButton>
            <Typography variant="h6" noWrap>FisioCentro</Typography>
          </Box>
          <Box>
            <IconButton onClick={(e) => setAnchorEl(e.currentTarget)}>
              <Avatar sx={{ width: 32, height: 32, bgcolor: "secondary.main" }}>
                {user?.nombre?.[0]?.toUpperCase() || "U"}
              </Avatar>
            </IconButton>
            <Menu anchorEl={anchorEl} open={!!anchorEl} onClose={() => setAnchorEl(null)}>
              <MenuItem disabled>
                {user?.nombre} {user?.apellidos} ({user?.rol})
              </MenuItem>
              <Divider />
              <MenuItem onClick={handleLogout}>
                <ListItemIcon><LogoutIcon fontSize="small" /></ListItemIcon>
                Cerrar sesión
              </MenuItem>
            </Menu>
          </Box>
        </Toolbar>
      </AppBar>

      <Drawer
        variant="permanent"
        sx={{
          width: DRAWER_WIDTH,
          flexShrink: 0,
          [`& .MuiDrawer-paper`]: { width: DRAWER_WIDTH, boxSizing: "border-box" },
        }}
      >
        <Toolbar />
        <List>
          {itemsVisibles.map((item) => (
            <ListItemButton
              key={item.path}
              selected={location.pathname.startsWith(item.path)}
              onClick={() => navigate(item.path)}
            >
              <ListItemIcon>{item.icon}</ListItemIcon>
              <ListItemText primary={item.label} />
            </ListItemButton>
          ))}
        </List>
      </Drawer>

      <Box component="main" sx={{ flexGrow: 1, p: 3, bgcolor: "background.default", minHeight: "100vh" }}>
        <Toolbar />
        <Outlet />
      </Box>
    </Box>
  );
}
