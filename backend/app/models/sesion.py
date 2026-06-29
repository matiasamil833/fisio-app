from datetime import datetime, time
from enum import Enum
from typing import Optional, TYPE_CHECKING
from sqlmodel import SQLModel, Field, Relationship

if TYPE_CHECKING:
    from app.models.paciente import Paciente
    from app.models.ficha import FichaTratamiento
    from app.models.asistencia import Asistencia


class EstadoSesionEnum(str, Enum):
    PROGRAMADA = "programada"
    REALIZADA = "realizada"
    CANCELADA = "cancelada"
    NO_ASISTIO = "no_asistio"


class Sesion(SQLModel, table=True):
    __tablename__ = "sesiones"

    id: Optional[int] = Field(default=None, primary_key=True)
    paciente_id: int = Field(foreign_key="pacientes.id")
    ficha_id: Optional[int] = Field(default=None, foreign_key="fichas_tratamiento.id")
    fisioterapeuta_id: Optional[int] = Field(default=None, foreign_key="usuarios.id")

    fecha_hora_inicio: datetime
    duracion_minutos: int = Field(default=45)
    estado: EstadoSesionEnum = Field(default=EstadoSesionEnum.PROGRAMADA)

    notificacion_enviada: bool = Field(default=False)
    notas: Optional[str] = None

    creado_en: datetime = Field(default_factory=datetime.utcnow)
    actualizado_en: datetime = Field(default_factory=datetime.utcnow)

    paciente: Optional["Paciente"] = Relationship(back_populates="sesiones")
    ficha: Optional["FichaTratamiento"] = Relationship(back_populates="sesiones")
    asistencia: Optional["Asistencia"] = Relationship(back_populates="sesion")
