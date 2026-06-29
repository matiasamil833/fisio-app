from datetime import datetime
from typing import Optional, List
from pydantic import BaseModel
from app.models.historial import TipoEventoEnum


class HistorialCreate(BaseModel):
    paciente_id: int
    ficha_id: Optional[int] = None
    tipo_evento: TipoEventoEnum = TipoEventoEnum.NOTA
    nota_clinica: str


class HistorialUpdate(BaseModel):
    nota_clinica: Optional[str] = None
    tipo_evento: Optional[TipoEventoEnum] = None


class AdjuntoRead(BaseModel):
    id: int
    nombre_archivo: str
    ruta_archivo: str
    tipo_mime: str
    subido_en: datetime

    class Config:
        from_attributes = True


class HistorialRead(BaseModel):
    id: int
    paciente_id: int
    ficha_id: Optional[int]
    tipo_evento: TipoEventoEnum
    fecha_evento: datetime
    nota_clinica: str
    autor_id: Optional[int]
    adjuntos: List[AdjuntoRead] = []

    class Config:
        from_attributes = True
