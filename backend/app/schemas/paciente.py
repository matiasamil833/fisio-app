from datetime import date, datetime
from typing import Optional
from pydantic import BaseModel, EmailStr


class PacienteBase(BaseModel):
    nombre: str
    apellidos: str
    dni: str
    fecha_nacimiento: date
    telefono: Optional[str] = None
    email: Optional[EmailStr] = None
    direccion: Optional[str] = None
    alergias: Optional[str] = None
    patologias_previas: Optional[str] = None
    medicacion: Optional[str] = None
    fisioterapeuta_id: Optional[int] = None


class PacienteCreate(PacienteBase):
    pass


class PacienteUpdate(BaseModel):
    nombre: Optional[str] = None
    apellidos: Optional[str] = None
    telefono: Optional[str] = None
    email: Optional[EmailStr] = None
    direccion: Optional[str] = None
    alergias: Optional[str] = None
    patologias_previas: Optional[str] = None
    medicacion: Optional[str] = None
    fisioterapeuta_id: Optional[int] = None


class PacienteBaja(BaseModel):
    motivo_baja: str
    fecha_baja: Optional[date] = None


class PacienteRead(PacienteBase):
    id: int
    fecha_alta: date
    activo: bool
    fecha_baja: Optional[date] = None
    motivo_baja: Optional[str] = None
    creado_en: datetime
    actualizado_en: datetime

    class Config:
        from_attributes = True
