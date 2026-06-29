from datetime import datetime
from enum import Enum
from typing import Optional, List, TYPE_CHECKING
from sqlmodel import SQLModel, Field, Relationship

if TYPE_CHECKING:
    from app.models.paciente import Paciente
    from app.models.ficha import FichaTratamiento


class TipoEventoEnum(str, Enum):
    NOTA = "nota"
    DIAGNOSTICO = "diagnostico"
    EVOLUCION = "evolucion"
    INCIDENCIA = "incidencia"
    OTRO = "otro"


class HistorialClinico(SQLModel, table=True):
    __tablename__ = "historial_clinico"

    id: Optional[int] = Field(default=None, primary_key=True)
    paciente_id: int = Field(foreign_key="pacientes.id")
    ficha_id: Optional[int] = Field(default=None, foreign_key="fichas_tratamiento.id")

    tipo_evento: TipoEventoEnum = Field(default=TipoEventoEnum.NOTA)
    fecha_evento: datetime = Field(default_factory=datetime.utcnow)
    nota_clinica: str
    autor_id: Optional[int] = Field(default=None, foreign_key="usuarios.id")

    creado_en: datetime = Field(default_factory=datetime.utcnow)

    paciente: Optional["Paciente"] = Relationship(back_populates="historial")
    ficha: Optional["FichaTratamiento"] = Relationship(back_populates="historial_eventos")
    adjuntos: List["Adjunto"] = Relationship(back_populates="historial")


class Adjunto(SQLModel, table=True):
    __tablename__ = "adjuntos"

    id: Optional[int] = Field(default=None, primary_key=True)
    historial_id: int = Field(foreign_key="historial_clinico.id")
    nombre_archivo: str
    ruta_archivo: str
    tipo_mime: str
    subido_en: datetime = Field(default_factory=datetime.utcnow)

    historial: Optional["HistorialClinico"] = Relationship(back_populates="adjuntos")
