from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from sqlmodel import Session, select
from app.core.database import get_session
from app.core.deps import require_admin, require_cualquiera
from app.core.security import hash_password
from app.models.usuario import Usuario, RolEnum
from app.schemas.auth import UsuarioCreate, UsuarioRead, UsuarioUpdate

router = APIRouter(prefix="/usuarios", tags=["Usuarios / Fisioterapeutas"])


@router.post("", response_model=UsuarioRead, status_code=status.HTTP_201_CREATED)
def crear_usuario(
    data: UsuarioCreate,
    session: Session = Depends(get_session),
    _: Usuario = Depends(require_admin),
):
    """Alta de un usuario interno (fisioterapeuta, recepción o administrador)."""
    existe = session.exec(select(Usuario).where(Usuario.email == data.email)).first()
    if existe:
        raise HTTPException(status_code=400, detail="El email ya está registrado")
    usuario = Usuario(
        nombre=data.nombre,
        apellidos=data.apellidos,
        email=data.email,
        hashed_password=hash_password(data.password),
        rol=data.rol,
    )
    session.add(usuario)
    session.commit()
    session.refresh(usuario)
    return usuario


@router.get("", response_model=List[UsuarioRead])
def listar_usuarios(
    rol: Optional[RolEnum] = None,
    activo: Optional[bool] = None,
    buscar: Optional[str] = None,
    session: Session = Depends(get_session),
    _: Usuario = Depends(require_cualquiera),
):
    query = select(Usuario)
    if rol:
        query = query.where(Usuario.rol == rol)
    if activo is not None:
        query = query.where(Usuario.activo == activo)
    if buscar:
        like = f"%{buscar}%"
        query = query.where(
            (Usuario.nombre.ilike(like)) | (Usuario.apellidos.ilike(like)) | (Usuario.email.ilike(like))
        )
    return session.exec(query).all()


@router.get("/{usuario_id}", response_model=UsuarioRead)
def obtener_usuario(
    usuario_id: int,
    session: Session = Depends(get_session),
    _: Usuario = Depends(require_cualquiera),
):
    usuario = session.get(Usuario, usuario_id)
    if not usuario:
        raise HTTPException(status_code=404, detail="Usuario no encontrado")
    return usuario


@router.put("/{usuario_id}", response_model=UsuarioRead)
def actualizar_usuario(
    usuario_id: int,
    data: UsuarioUpdate,
    session: Session = Depends(get_session),
    _: Usuario = Depends(require_admin),
):
    usuario = session.get(Usuario, usuario_id)
    if not usuario:
        raise HTTPException(status_code=404, detail="Usuario no encontrado")
    for key, value in data.model_dump(exclude_unset=True).items():
        setattr(usuario, key, value)
    session.add(usuario)
    session.commit()
    session.refresh(usuario)
    return usuario


@router.patch("/{usuario_id}/activar", response_model=UsuarioRead)
def activar_usuario(
    usuario_id: int,
    session: Session = Depends(get_session),
    _: Usuario = Depends(require_admin),
):
    """Activa un usuario. Solo los usuarios activos pueden iniciar sesión en el portal."""
    usuario = session.get(Usuario, usuario_id)
    if not usuario:
        raise HTTPException(status_code=404, detail="Usuario no encontrado")
    usuario.activo = True
    session.add(usuario)
    session.commit()
    session.refresh(usuario)
    return usuario


@router.patch("/{usuario_id}/desactivar", response_model=UsuarioRead)
def desactivar_usuario(
    usuario_id: int,
    session: Session = Depends(get_session),
    current_user: Usuario = Depends(require_admin),
):
    """Desactiva un usuario. A partir de este momento no podrá iniciar sesión (login y refresh quedan bloqueados)."""
    if usuario_id == current_user.id:
        raise HTTPException(status_code=400, detail="No puedes desactivar tu propio usuario")
    usuario = session.get(Usuario, usuario_id)
    if not usuario:
        raise HTTPException(status_code=404, detail="Usuario no encontrado")
    usuario.activo = False
    session.add(usuario)
    session.commit()
    session.refresh(usuario)
    return usuario
