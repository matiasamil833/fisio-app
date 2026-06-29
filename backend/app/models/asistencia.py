from datetime import datetime, time
from enum import Enum
from typing import Optional, TYPE_CHECKING
from sqlmodel import SQLModel, Field, Relationship

if TYPE_CHECKING:
    from app.models.sesion import Sesion


class EstadoAsistenciaEnum(str, Enum):
    ASISTIO = "asistio"
    NO_ASISTIO = "no_asistio"
    CANCELO = "cancelo"


class Asistencia(SQLModel, table=True):
    __tablename__ = "asistencias"

    id: Optional[int] = Field(default=None, primary_key=True)
    sesion_id: int = Field(foreign_key="sesiones.id", unique=True)

    estado: EstadoAsistenciaEnum = Field(default=EstadoAsistenciaEnum.ASISTIO)
    hora_entrada: Optional[time] = None
    hora_salida: Optional[time] = None
    observaciones: Optional[str] = None

    registrado_por_id: Optional[int] = Field(default=None, foreign_key="usuarios.id")
    creado_en: datetime = Field(default_factory=datetime.utcnow)

    sesion: Optional["Sesion"] = Relationship(back_populates="asistencia")
