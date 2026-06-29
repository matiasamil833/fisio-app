from datetime import date, datetime
from typing import Optional, List, TYPE_CHECKING
from sqlmodel import SQLModel, Field, Relationship

if TYPE_CHECKING:
    from app.models.historial import HistorialClinico
    from app.models.ficha import FichaTratamiento
    from app.models.sesion import Sesion


class Paciente(SQLModel, table=True):
    __tablename__ = "pacientes"

    id: Optional[int] = Field(default=None, primary_key=True)
    nombre: str
    apellidos: str
    dni: str = Field(index=True, unique=True)
    fecha_nacimiento: date
    telefono: Optional[str] = None
    email: Optional[str] = None
    direccion: Optional[str] = None

    alergias: Optional[str] = None
    patologias_previas: Optional[str] = None
    medicacion: Optional[str] = None

    fecha_alta: date = Field(default_factory=date.today)

    fisioterapeuta_id: Optional[int] = Field(default=None, foreign_key="usuarios.id")

    # baja lógica
    activo: bool = Field(default=True)
    fecha_baja: Optional[date] = None
    motivo_baja: Optional[str] = None

    creado_en: datetime = Field(default_factory=datetime.utcnow)
    actualizado_en: datetime = Field(default_factory=datetime.utcnow)

    historial: List["HistorialClinico"] = Relationship(back_populates="paciente")
    fichas: List["FichaTratamiento"] = Relationship(back_populates="paciente")
    sesiones: List["Sesion"] = Relationship(back_populates="paciente")
