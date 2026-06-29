from datetime import datetime, time
from typing import Optional
from pydantic import BaseModel
from app.models.asistencia import EstadoAsistenciaEnum


class AsistenciaCreate(BaseModel):
    sesion_id: int
    estado: EstadoAsistenciaEnum = EstadoAsistenciaEnum.ASISTIO
    hora_entrada: Optional[time] = None
    hora_salida: Optional[time] = None
    observaciones: Optional[str] = None


class AsistenciaUpdate(BaseModel):
    estado: Optional[EstadoAsistenciaEnum] = None
    hora_entrada: Optional[time] = None
    hora_salida: Optional[time] = None
    observaciones: Optional[str] = None


class AsistenciaRead(BaseModel):
    id: int
    sesion_id: int
    estado: EstadoAsistenciaEnum
    hora_entrada: Optional[time]
    hora_salida: Optional[time]
    observaciones: Optional[str]
    registrado_por_id: Optional[int]
    creado_en: datetime

    class Config:
        from_attributes = True
