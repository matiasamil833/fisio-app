from datetime import datetime
from typing import Optional
from pydantic import BaseModel
from app.models.sesion import EstadoSesionEnum


class SesionCreate(BaseModel):
    paciente_id: int
    ficha_id: Optional[int] = None
    fisioterapeuta_id: Optional[int] = None
    fecha_hora_inicio: datetime
    duracion_minutos: int = 45
    notas: Optional[str] = None
    enviar_notificacion: bool = False


class SesionUpdate(BaseModel):
    fecha_hora_inicio: Optional[datetime] = None
    duracion_minutos: Optional[int] = None
    fisioterapeuta_id: Optional[int] = None
    notas: Optional[str] = None
    estado: Optional[EstadoSesionEnum] = None


class SesionRead(BaseModel):
    id: int
    paciente_id: int
    ficha_id: Optional[int]
    fisioterapeuta_id: Optional[int]
    fecha_hora_inicio: datetime
    duracion_minutos: int
    estado: EstadoSesionEnum
    notificacion_enviada: bool
    notas: Optional[str]

    class Config:
        from_attributes = True
