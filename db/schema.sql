-- ====================================================================
-- ESQUEMA DE BASE DE DATOS - CENTRO DE FISIOTERAPIA
-- PostgreSQL 14+
-- ====================================================================

CREATE TYPE rol_enum AS ENUM ('administrador', 'fisioterapeuta', 'recepcion');
CREATE TYPE tipo_evento_enum AS ENUM ('nota', 'diagnostico', 'evolucion', 'incidencia', 'otro');
CREATE TYPE estado_ficha_enum AS ENUM ('abierta', 'cerrada');
CREATE TYPE estado_sesion_enum AS ENUM ('programada', 'realizada', 'cancelada', 'no_asistio');
CREATE TYPE estado_asistencia_enum AS ENUM ('asistio', 'no_asistio', 'cancelo');

-- --------------------------------------------------------------------
-- USUARIOS (administradores, fisioterapeutas, recepción)
-- --------------------------------------------------------------------
CREATE TABLE usuarios (
    id                  SERIAL PRIMARY KEY,
    nombre              VARCHAR(100) NOT NULL,
    apellidos           VARCHAR(150) NOT NULL,
    email               VARCHAR(150) NOT NULL UNIQUE,
    hashed_password     VARCHAR(255) NOT NULL,
    rol                 rol_enum NOT NULL DEFAULT 'recepcion',
    activo              BOOLEAN NOT NULL DEFAULT TRUE,
    reset_token         VARCHAR(255),
    reset_token_expira  TIMESTAMP,
    creado_en           TIMESTAMP NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_usuarios_email ON usuarios(email);

-- --------------------------------------------------------------------
-- PACIENTES
-- --------------------------------------------------------------------
CREATE TABLE pacientes (
    id                   SERIAL PRIMARY KEY,
    nombre               VARCHAR(100) NOT NULL,
    apellidos            VARCHAR(150) NOT NULL,
    dni                  VARCHAR(20) NOT NULL UNIQUE,
    fecha_nacimiento     DATE NOT NULL,
    telefono             VARCHAR(20),
    email                VARCHAR(150),
    direccion            VARCHAR(255),
    alergias             TEXT,
    patologias_previas   TEXT,
    medicacion           TEXT,
    fecha_alta           DATE NOT NULL DEFAULT CURRENT_DATE,
    fisioterapeuta_id    INTEGER REFERENCES usuarios(id) ON DELETE SET NULL,
    activo               BOOLEAN NOT NULL DEFAULT TRUE,
    fecha_baja           DATE,
    motivo_baja          TEXT,
    creado_en            TIMESTAMP NOT NULL DEFAULT NOW(),
    actualizado_en       TIMESTAMP NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_pacientes_dni ON pacientes(dni);
CREATE INDEX idx_pacientes_fisio ON pacientes(fisioterapeuta_id);
CREATE INDEX idx_pacientes_activo ON pacientes(activo);

-- --------------------------------------------------------------------
-- FICHAS DE TRATAMIENTO
-- --------------------------------------------------------------------
CREATE TABLE fichas_tratamiento (
    id                     SERIAL PRIMARY KEY,
    paciente_id            INTEGER NOT NULL REFERENCES pacientes(id) ON DELETE CASCADE,
    fisioterapeuta_id      INTEGER REFERENCES usuarios(id) ON DELETE SET NULL,
    fecha_inicio           DATE NOT NULL DEFAULT CURRENT_DATE,
    diagnostico            TEXT NOT NULL,
    objetivos              TEXT NOT NULL,
    sesiones_previstas     INTEGER NOT NULL DEFAULT 1 CHECK (sesiones_previstas > 0),
    sesiones_realizadas    INTEGER NOT NULL DEFAULT 0 CHECK (sesiones_realizadas >= 0),
    estado                 estado_ficha_enum NOT NULL DEFAULT 'abierta',
    fecha_renovacion       DATE,
    objetivos_adicionales  TEXT,
    fecha_cierre           DATE,
    resultado              TEXT,
    motivo_cierre          TEXT,
    creado_en              TIMESTAMP NOT NULL DEFAULT NOW(),
    actualizado_en         TIMESTAMP NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_fichas_paciente ON fichas_tratamiento(paciente_id);
CREATE INDEX idx_fichas_estado ON fichas_tratamiento(estado);

-- --------------------------------------------------------------------
-- HISTORIAL CLÍNICO (eventos cronológicos por paciente / ficha)
-- --------------------------------------------------------------------
CREATE TABLE historial_clinico (
    id              SERIAL PRIMARY KEY,
    paciente_id     INTEGER NOT NULL REFERENCES pacientes(id) ON DELETE CASCADE,
    ficha_id        INTEGER REFERENCES fichas_tratamiento(id) ON DELETE SET NULL,
    tipo_evento     tipo_evento_enum NOT NULL DEFAULT 'nota',
    fecha_evento    TIMESTAMP NOT NULL DEFAULT NOW(),
    nota_clinica    TEXT NOT NULL,
    autor_id        INTEGER REFERENCES usuarios(id) ON DELETE SET NULL,
    creado_en       TIMESTAMP NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_historial_paciente ON historial_clinico(paciente_id);
CREATE INDEX idx_historial_ficha ON historial_clinico(ficha_id);
CREATE INDEX idx_historial_fecha ON historial_clinico(fecha_evento);

-- --------------------------------------------------------------------
-- ADJUNTOS (PDF / imágenes vinculados a un evento del historial)
-- --------------------------------------------------------------------
CREATE TABLE adjuntos (
    id               SERIAL PRIMARY KEY,
    historial_id     INTEGER NOT NULL REFERENCES historial_clinico(id) ON DELETE CASCADE,
    nombre_archivo   VARCHAR(255) NOT NULL,
    ruta_archivo     VARCHAR(500) NOT NULL,
    tipo_mime        VARCHAR(100) NOT NULL,
    subido_en        TIMESTAMP NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_adjuntos_historial ON adjuntos(historial_id);

-- --------------------------------------------------------------------
-- SESIONES (calendario / agenda)
-- --------------------------------------------------------------------
CREATE TABLE sesiones (
    id                    SERIAL PRIMARY KEY,
    paciente_id           INTEGER NOT NULL REFERENCES pacientes(id) ON DELETE CASCADE,
    ficha_id              INTEGER REFERENCES fichas_tratamiento(id) ON DELETE SET NULL,
    fisioterapeuta_id     INTEGER REFERENCES usuarios(id) ON DELETE SET NULL,
    fecha_hora_inicio     TIMESTAMP NOT NULL,
    duracion_minutos      INTEGER NOT NULL DEFAULT 45 CHECK (duracion_minutos > 0),
    estado                estado_sesion_enum NOT NULL DEFAULT 'programada',
    notificacion_enviada  BOOLEAN NOT NULL DEFAULT FALSE,
    notas                 TEXT,
    creado_en             TIMESTAMP NOT NULL DEFAULT NOW(),
    actualizado_en        TIMESTAMP NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_sesiones_paciente ON sesiones(paciente_id);
CREATE INDEX idx_sesiones_fisio ON sesiones(fisioterapeuta_id);
CREATE INDEX idx_sesiones_fecha ON sesiones(fecha_hora_inicio);
CREATE INDEX idx_sesiones_estado ON sesiones(estado);

-- --------------------------------------------------------------------
-- ASISTENCIAS (control de asistencia ligado 1:1 a una sesión)
-- --------------------------------------------------------------------
CREATE TABLE asistencias (
    id                   SERIAL PRIMARY KEY,
    sesion_id            INTEGER NOT NULL UNIQUE REFERENCES sesiones(id) ON DELETE CASCADE,
    estado               estado_asistencia_enum NOT NULL DEFAULT 'asistio',
    hora_entrada         TIME,
    hora_salida          TIME,
    observaciones        TEXT,
    registrado_por_id    INTEGER REFERENCES usuarios(id) ON DELETE SET NULL,
    creado_en            TIMESTAMP NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_asistencias_sesion ON asistencias(sesion_id);

-- --------------------------------------------------------------------
-- TRIGGER genérico para actualizar 'actualizado_en'
-- --------------------------------------------------------------------
CREATE OR REPLACE FUNCTION fn_actualizar_timestamp()
RETURNS TRIGGER AS $$
BEGIN
    NEW.actualizado_en = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_pacientes_update BEFORE UPDATE ON pacientes
    FOR EACH ROW EXECUTE FUNCTION fn_actualizar_timestamp();

CREATE TRIGGER trg_fichas_update BEFORE UPDATE ON fichas_tratamiento
    FOR EACH ROW EXECUTE FUNCTION fn_actualizar_timestamp();

CREATE TRIGGER trg_sesiones_update BEFORE UPDATE ON sesiones
    FOR EACH ROW EXECUTE FUNCTION fn_actualizar_timestamp();

-- --------------------------------------------------------------------
-- Relaciones N:M implícitas:
--   pacientes <-> usuarios (un fisio atiende muchos pacientes, y aunque
--   cada paciente tiene 1 fisio responsable, las SESIONES permiten que
--   distintos fisios atiendan a un paciente a lo largo del tiempo: N:M
--   real materializada en la tabla 'sesiones').
-- --------------------------------------------------------------------

-- Usuario administrador inicial (password: Admin123! -- CAMBIAR EN PRODUCCIÓN)
-- El hash se genera con bcrypt desde la aplicación (ver backend/app/scripts/seed.py)
