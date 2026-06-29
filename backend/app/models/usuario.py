from datetime import datetime
from enum import Enum
from typing import Optional
from sqlmodel import SQLModel, Field


class RolEnum(str, Enum):
    ADMIN = "administrador"
    FISIO = "fisioterapeuta"
    RECEPCION = "recepcion"


class Usuario(SQLModel, table=True):
    __tablename__ = "usuarios"

    id: Optional[int] = Field(default=None, primary_key=True)
    nombre: str
    apellidos: str
    email: str = Field(index=True, unique=True)
    hashed_password: str
    rol: RolEnum = Field(default=RolEnum.RECEPCION)
    activo: bool = Field(default=True)
    creado_en: datetime = Field(default_factory=datetime.utcnow)

    # token de un solo uso para recuperación de contraseña
    reset_token: Optional[str] = Field(default=None, index=True)
    reset_token_expira: Optional[datetime] = None
