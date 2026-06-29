from datetime import date, datetime
from typing import Optional
from pydantic import BaseModel
from app.models.ficha import EstadoFichaEnum


class FichaCreate(BaseModel):
    paciente_id: int
    fisioterapeuta_id: Optional[int] = None
    diagnostico: str
    objetivos: str
    sesiones_previstas: int = 1
    fecha_inicio: Optional[date] = None


class FichaUpdate(BaseModel):
    diagnostico: Optional[str] = None
    objetivos: Optional[str] = None
    sesiones_previstas: Optional[int] = None
    fisioterapeuta_id: Optional[int] = None


class FichaRenovar(BaseModel):
    sesiones_adicionales: int
    objetivos_adicionales: Optional[str] = None
    fecha_renovacion: Optional[date] = None


class FichaCerrar(BaseModel):
    resultado: str
    motivo_cierre: str
    fecha_cierre: Optional[date] = None


class FichaRead(BaseModel):
    id: int
    paciente_id: int
    fisioterapeuta_id: Optional[int]
    fecha_inicio: date
    diagnostico: str
    objetivos: str
    sesiones_previstas: int
    sesiones_realizadas: int
    estado: EstadoFichaEnum
    fecha_renovacion: Optional[date]
    objetivos_adicionales: Optional[str]
    fecha_cierre: Optional[date]
    resultado: Optional[str]
    motivo_cierre: Optional[str]
    creado_en: datetime
    actualizado_en: datetime

    class Config:
        from_attributes = True
