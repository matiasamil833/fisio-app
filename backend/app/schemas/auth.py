from datetime import datetime
from typing import Optional
from pydantic import BaseModel, EmailStr
from app.models.usuario import RolEnum


class UsuarioCreate(BaseModel):
    nombre: str
    apellidos: str
    email: EmailStr
    password: str
    rol: RolEnum = RolEnum.RECEPCION


class UsuarioRead(BaseModel):
    id: int
    nombre: str
    apellidos: str
    email: EmailStr
    rol: RolEnum
    activo: bool
    creado_en: datetime


class UsuarioUpdate(BaseModel):
    nombre: Optional[str] = None
    apellidos: Optional[str] = None
    rol: Optional[RolEnum] = None
    activo: Optional[bool] = None


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class TokenResponse(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"


class RefreshRequest(BaseModel):
    refresh_token: str


class PasswordResetRequest(BaseModel):
    email: EmailStr


class PasswordResetConfirm(BaseModel):
    token: str
    nueva_password: str
