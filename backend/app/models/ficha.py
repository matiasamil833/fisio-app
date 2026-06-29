from datetime import date, datetime
from enum import Enum
from typing import Optional, List, TYPE_CHECKING
from sqlmodel import SQLModel, Field, Relationship

if TYPE_CHECKING:
    from app.models.paciente import Paciente
    from app.models.historial import HistorialClinico
    from app.models.sesion import Sesion


class EstadoFichaEnum(str, Enum):
    ABIERTA = "abierta"
    CERRADA = "cerrada"


class FichaTratamiento(SQLModel, table=True):
    __tablename__ = "fichas_tratamiento"

    id: Optional[int] = Field(default=None, primary_key=True)
    paciente_id: int = Field(foreign_key="pacientes.id")
    fisioterapeuta_id: Optional[int] = Field(default=None, foreign_key="usuarios.id")

    fecha_inicio: date = Field(default_factory=date.today)
    diagnostico: str
    objetivos: str
    sesiones_previstas: int = Field(default=1)
    sesiones_realizadas: int = Field(default=0)

    estado: EstadoFichaEnum = Field(default=EstadoFichaEnum.ABIERTA)

    # renovación
    fecha_renovacion: Optional[date] = None
    objetivos_adicionales: Optional[str] = None

    # cierre
    fecha_cierre: Optional[date] = None
    resultado: Optional[str] = None
    motivo_cierre: Optional[str] = None

    creado_en: datetime = Field(default_factory=datetime.utcnow)
    actualizado_en: datetime = Field(default_factory=datetime.utcnow)

    paciente: Optional["Paciente"] = Relationship(back_populates="fichas")
    historial_eventos: List["HistorialClinico"] = Relationship(back_populates="ficha")
    sesiones: List["Sesion"] = Relationship(back_populates="ficha")
