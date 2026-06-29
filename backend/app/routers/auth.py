import secrets
from datetime import datetime, timedelta
from fastapi import APIRouter, Depends, HTTPException, status
from sqlmodel import Session, select
from app.core.database import get_session
from app.core.security import (
    verify_password,
    create_access_token,
    create_refresh_token,
    decode_token,
    hash_password,
)
from app.core.deps import get_current_user, require_admin
from app.models.usuario import Usuario
from app.schemas.auth import (
    LoginRequest,
    TokenResponse,
    RefreshRequest,
    UsuarioCreate,
    UsuarioRead,
    PasswordResetRequest,
    PasswordResetConfirm,
)

router = APIRouter(prefix="/auth", tags=["Autenticación"])


@router.post("/login", response_model=TokenResponse)
def login(data: LoginRequest, session: Session = Depends(get_session)):
    user = session.exec(select(Usuario).where(Usuario.email == data.email)).first()
    if not user or not verify_password(data.password, user.hashed_password):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Credenciales inválidas")
    if not user.activo:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Usuario desactivado")
    return TokenResponse(
        access_token=create_access_token(str(user.id), user.rol),
        refresh_token=create_refresh_token(str(user.id)),
    )


@router.post("/refresh", response_model=TokenResponse)
def refresh(data: RefreshRequest, session: Session = Depends(get_session)):
    payload = decode_token(data.refresh_token, refresh=True)
    if not payload or payload.get("type") != "refresh":
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Refresh token inválido")
    user = session.get(Usuario, int(payload["sub"]))
    if not user or not user.activo:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Usuario no válido")
    return TokenResponse(
        access_token=create_access_token(str(user.id), user.rol),
        refresh_token=create_refresh_token(str(user.id)),
    )


@router.post("/logout")
def logout():
    # El logout es responsabilidad del cliente: descarta los tokens almacenados.
    # Si se requiere invalidación server-side, añadir una blacklist de tokens (p.ej. Redis).
    return {"detail": "Sesión cerrada correctamente"}


@router.get("/me", response_model=UsuarioRead)
def me(current_user: Usuario = Depends(get_current_user)):
    return current_user


@router.post("/password-reset/request")
def solicitar_reset(data: PasswordResetRequest, session: Session = Depends(get_session)):
    user = session.exec(select(Usuario).where(Usuario.email == data.email)).first()
    if user:
        token = secrets.token_urlsafe(32)
        user.reset_token = token
        user.reset_token_expira = datetime.utcnow() + timedelta(hours=1)
        session.add(user)
        session.commit()
        # En producción: enviar `token` por email mediante un servicio externo (SMTP/SES/SendGrid).
    # Respuesta genérica para no filtrar si el email existe o no
    return {"detail": "Si el email existe, se ha enviado un enlace de recuperación"}


@router.post("/password-reset/confirm")
def confirmar_reset(data: PasswordResetConfirm, session: Session = Depends(get_session)):
    user = session.exec(select(Usuario).where(Usuario.reset_token == data.token)).first()
    if not user or not user.reset_token_expira or user.reset_token_expira < datetime.utcnow():
        raise HTTPException(status_code=400, detail="Token inválido o caducado")
    user.hashed_password = hash_password(data.nueva_password)
    user.reset_token = None
    user.reset_token_expira = None
    session.add(user)
    session.commit()
    return {"detail": "Contraseña actualizada correctamente"}
