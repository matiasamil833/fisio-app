# 🏥 FisioCentro — Plataforma de Gestión Integral para Centros de Fisioterapia

Aplicación web full-stack para gestionar pacientes, historial clínico, fichas de
tratamiento, calendario de sesiones y control de asistencia.

---

## 1. Arquitectura del proyecto

```
fisio-app/
├── backend/                     # API FastAPI
│   ├── app/
│   │   ├── core/                # config, seguridad (JWT), DB, dependencias de rol
│   │   ├── models/               # Entidades SQLModel (tablas)
│   │   ├── schemas/               # Esquemas Pydantic (entrada/salida)
│   │   ├── routers/               # Endpoints REST por módulo
│   │   ├── scripts/                # Seed de datos (usuario admin inicial)
│   │   └── main.py                 # Punto de entrada FastAPI
│   ├── alembic/                    # Migraciones de base de datos
│   ├── requirements.txt
│   ├── Dockerfile
│   └── .env.example
│
├── frontend/                     # SPA React + MUI
│   ├── src/
│   │   ├── api/                    # Cliente axios + endpoints tipados
│   │   ├── store/                   # Estado global (Zustand): auth, pacientes
│   │   ├── components/               # Layout, navegación
│   │   ├── routes/                    # ProtectedRoute (auth + roles)
│   │   └── pages/                      # Login, Dashboard, Pacientes, Fichas,
│   │                                     Calendario, Asistencia
│   ├── package.json
│   ├── vite.config.js
│   └── Dockerfile / nginx.conf
│
├── db/
│   └── schema.sql                  # Esquema SQL completo de referencia
│
└── docker-compose.yml             # Orquesta db + backend + frontend
```

### Decisiones técnicas relevantes

| Aspecto | Elección | Motivo |
|---|---|---|
| ORM | **SQLModel** (sobre SQLAlchemy) | Unifica modelos de tabla y esquemas Pydantic, reduce duplicación, idiomático con FastAPI |
| Estado global frontend | **Zustand** | Menor boilerplate que Redux Toolkit para el tamaño de esta app; persistencia de sesión integrada (`persist` middleware) |
| Autenticación | **JWT access + refresh** | Access token de vida corta (30 min) + refresh token (7 días) renovado automáticamente por un interceptor de axios |
| Baja de pacientes | **Baja lógica** (`activo=false`) | Cumplimiento normativo: el historial clínico nunca se destruye |
| Migraciones | **Alembic** | Versionado controlado del esquema en producción (en vez de `create_all`) |

---

## 2. Modelo de datos (resumen)

```
usuarios (1) ────< pacientes (N)              [fisioterapeuta_id]
pacientes (1) ───< historial_clinico (N)
pacientes (1) ───< fichas_tratamiento (N)
fichas_tratamiento (1) ──< historial_clinico (N)   [vínculo opcional ficha_id]
fichas_tratamiento (1) ──< sesiones (N)
pacientes (1) ───< sesiones (N)
sesiones (1) ────── asistencias (1)            [relación 1:1]
historial_clinico (1) ──< adjuntos (N)
```

Relación N:M real: un **fisioterapeuta** puede atender a muchos **pacientes** a
lo largo del tiempo, y un paciente puede ser atendido por distintos
fisioterapeutas en diferentes sesiones — esta relación N:M queda materializada
en la tabla `sesiones` (que referencia tanto a `paciente_id` como a
`fisioterapeuta_id`).

El esquema SQL completo, con tipos `ENUM`, claves foráneas, índices,
restricciones `CHECK` y triggers de auditoría (`actualizado_en`), está en
[`db/schema.sql`](./db/schema.sql).

---

## 3. Endpoints principales (API REST)

Documentación interactiva autogenerada disponible en:
`http://localhost:8000/api/v1/docs` (Swagger UI) y `/api/v1/redoc`.

| Módulo | Método | Ruta | Descripción |
|---|---|---|---|
| Auth | POST | `/api/v1/auth/login` | Login, devuelve access + refresh token |
| Auth | POST | `/api/v1/auth/refresh` | Renueva el access token |
| Auth | POST | `/api/v1/auth/logout` | Cierre de sesión (cliente descarta tokens) |
| Auth | GET | `/api/v1/auth/me` | Usuario autenticado actual |
| Auth | POST | `/api/v1/auth/usuarios` | Crear usuario (solo Admin) |
| Auth | POST | `/api/v1/auth/password-reset/request` | Solicitar recuperación de contraseña |
| Auth | POST | `/api/v1/auth/password-reset/confirm` | Confirmar nueva contraseña con token |
| Pacientes | POST/GET/PUT | `/api/v1/pacientes` | CRUD de pacientes |
| Pacientes | PATCH | `/api/v1/pacientes/{id}/baja` | Baja lógica |
| Pacientes | PATCH | `/api/v1/pacientes/{id}/reactivar` | Reactivar paciente |
| Historial | POST/GET/PUT/DELETE | `/api/v1/historial` | CRUD de eventos clínicos |
| Historial | POST | `/api/v1/historial/{id}/adjuntos` | Subir PDF/imagen |
| Fichas | POST/GET/PUT | `/api/v1/fichas` | CRUD de fichas de tratamiento |
| Fichas | PATCH | `/api/v1/fichas/{id}/renovar` | Renovar sesiones/objetivos |
| Fichas | PATCH | `/api/v1/fichas/{id}/cerrar` | Cerrar ficha |
| Sesiones | POST/GET/PUT | `/api/v1/sesiones` | Agenda: crear, listar (filtrable por rango), modificar |
| Sesiones | PATCH | `/api/v1/sesiones/{id}/cancelar` | Cancelar cita |
| Sesiones | GET | `/api/v1/sesiones/disponibilidad/huecos` | Franjas libres por fisioterapeuta/día |
| Asistencia | POST/GET/PUT | `/api/v1/asistencias` | Fichar y consultar asistencia |

### Roles y permisos

| Rol | Permisos |
|---|---|
| **Administrador** | Acceso total, gestión de usuarios |
| **Fisioterapeuta** | Pacientes, historial, fichas, calendario, asistencia |
| **Recepción** | Alta de pacientes, calendario, asistencia (sin fichas clínicas) |

La protección se implementa con dependencias de FastAPI (`require_admin`,
`require_admin_o_fisio`, `require_cualquiera`) verificando el rol embebido en
el JWT.

---

## 4. Ejemplos de llamadas a la API

**Login:**
```bash
curl -X POST http://localhost:8000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email": "admin@fisiocentro.com", "password": "Admin123!"}'
```

**Crear paciente (con token):**
```bash
curl -X POST http://localhost:8000/api/v1/pacientes \
  -H "Authorization: Bearer <ACCESS_TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{
    "nombre": "María",
    "apellidos": "García López",
    "dni": "12345678A",
    "fecha_nacimiento": "1985-04-12",
    "telefono": "600111222",
    "alergias": "Ninguna",
    "fisioterapeuta_id": 2
  }'
```

**Crear una cita:**
```bash
curl -X POST http://localhost:8000/api/v1/sesiones \
  -H "Authorization: Bearer <ACCESS_TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{
    "paciente_id": 1,
    "fisioterapeuta_id": 2,
    "fecha_hora_inicio": "2026-07-01T10:00:00",
    "duracion_minutos": 45
  }'
```

**Fichar asistencia:**
```bash
curl -X POST http://localhost:8000/api/v1/asistencias \
  -H "Authorization: Bearer <ACCESS_TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{"sesion_id": 1, "estado": "asistio", "hora_entrada": "10:02", "hora_salida": "10:45"}'
```

---

## 5. Instrucciones de despliegue

### Opción A — Con Docker (recomendado)

```bash
cd fisio-app
docker compose up --build
```

Esto levanta:
- `db` → PostgreSQL 16 en `localhost:5432`
- `backend` → FastAPI en `http://localhost:8000` (docs en `/api/v1/docs`)
- `frontend` → React servido por nginx en `http://localhost:5173`

Tras el primer arranque, crea el usuario administrador inicial:
```bash
docker compose exec backend python -m app.scripts.seed
```
Credenciales por defecto: `admin@fisiocentro.com` / `Admin123!` — **cámbialas en producción**.

### Opción B — Desarrollo local sin Docker

**Backend:**
```bash
cd backend
python -m venv venv && source venv/bin/activate
pip install -r requirements.txt
cp .env.example .env   # ajusta DATABASE_URL si es necesario
# Crea la base de datos en PostgreSQL local: fisio_db
alembic revision --autogenerate -m "init"
alembic upgrade head
python -m app.scripts.seed
uvicorn app.main:app --reload
```

**Frontend:**
```bash
cd frontend
npm install
npm run dev
```
La app queda disponible en `http://localhost:5173` (proxy automático de `/api` hacia el backend en `:8000`).

### Migraciones con Alembic

```bash
# Generar una nueva migración tras cambiar los modelos
alembic revision --autogenerate -m "descripcion_del_cambio"

# Aplicar migraciones pendientes
alembic upgrade head
```

---

## 6. Próximos pasos sugeridos

- Integrar un proveedor real de email/SMS para las notificaciones de citas (SendGrid, Twilio).
- Añadir tests automatizados (pytest + httpx para backend, Vitest/RTL para frontend).
- Implementar exportación de informes en PDF (resumen de ficha clínica).
- Añadir auditoría de accesos al historial clínico (quién consultó qué y cuándo).
- Vista de calendario tipo "grid" por horas (actualmente la vista semanal/mensual se presenta agrupada por día y hora; un componente tipo FullCalendar podría sustituirla si se requiere una cuadrícula visual más avanzada).
