from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from sqlmodel import Session, select
from app.core.database import get_session
from app.core.security import decode_token
from app.models.usuario import Usuario, RolEnum

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/v1/auth/login")


def get_current_user(
    token: str = Depends(oauth2_scheme),
    session: Session = Depends(get_session),
) -> Usuario:
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="No se pudo validar las credenciales",
        headers={"WWW-Authenticate": "Bearer"},
    )
    payload = decode_token(token)
    if not payload or payload.get("type") != "access":
        raise credentials_exception
    user_id = payload.get("sub")
    user = session.get(Usuario, int(user_id))
    if not user or not user.activo:
        raise credentials_exception
    return user


def require_roles(*roles: RolEnum):
    def checker(current_user: Usuario = Depends(get_current_user)) -> Usuario:
        if current_user.rol not in roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="No tiene permisos suficientes para esta operación",
            )
        return current_user

    return checker


# Atajos comunes de permisos
require_admin = require_roles(RolEnum.ADMIN)
require_admin_o_fisio = require_roles(RolEnum.ADMIN, RolEnum.FISIO)
require_cualquiera = require_roles(RolEnum.ADMIN, RolEnum.FISIO, RolEnum.RECEPCION)
