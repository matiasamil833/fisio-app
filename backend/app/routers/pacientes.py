from datetime import date, datetime
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlmodel import Session, select
from app.core.database import get_session
from app.core.deps import get_current_user, require_admin_o_fisio, require_cualquiera
from app.models.usuario import Usuario
from app.models.paciente import Paciente
from app.schemas.paciente import PacienteCreate, PacienteUpdate, PacienteRead, PacienteBaja

router = APIRouter(prefix="/pacientes", tags=["Pacientes"])


@router.post("", response_model=PacienteRead, status_code=status.HTTP_201_CREATED)
def crear_paciente(
    data: PacienteCreate,
    session: Session = Depends(get_session),
    _: Usuario = Depends(require_cualquiera),
):
    existe = session.exec(select(Paciente).where(Paciente.dni == data.dni)).first()
    if existe:
        raise HTTPException(status_code=400, detail="Ya existe un paciente con ese DNI")
    paciente = Paciente(**data.model_dump())
    session.add(paciente)
    session.commit()
    session.refresh(paciente)
    return paciente


@router.get("", response_model=List[PacienteRead])
def listar_pacientes(
    activo: Optional[bool] = Query(default=True),
    fisioterapeuta_id: Optional[int] = None,
    buscar: Optional[str] = Query(default=None, description="Busca por nombre, apellidos o DNI"),
    skip: int = 0,
    limit: int = 100,
    session: Session = Depends(get_session),
    current_user: Usuario = Depends(require_cualquiera),
):
    query = select(Paciente)
    if activo is not None:
        query = query.where(Paciente.activo == activo)
    # Un fisioterapeuta solo puede ver sus propios pacientes asignados
    if current_user.rol.value == "fisioterapeuta":
        query = query.where(Paciente.fisioterapeuta_id == current_user.id)
    elif fisioterapeuta_id:
        query = query.where(Paciente.fisioterapeuta_id == fisioterapeuta_id)
    if buscar:
        like = f"%{buscar}%"
        query = query.where(
            (Paciente.nombre.ilike(like)) | (Paciente.apellidos.ilike(like)) | (Paciente.dni.ilike(like))
        )
    query = query.offset(skip).limit(limit)
    return session.exec(query).all()


@router.get("/{paciente_id}", response_model=PacienteRead)
def obtener_paciente(
    paciente_id: int,
    session: Session = Depends(get_session),
    _: Usuario = Depends(require_cualquiera),
):
    paciente = session.get(Paciente, paciente_id)
    if not paciente:
        raise HTTPException(status_code=404, detail="Paciente no encontrado")
    return paciente


@router.put("/{paciente_id}", response_model=PacienteRead)
def actualizar_paciente(
    paciente_id: int,
    data: PacienteUpdate,
    session: Session = Depends(get_session),
    _: Usuario = Depends(require_admin_o_fisio),
):
    paciente = session.get(Paciente, paciente_id)
    if not paciente:
        raise HTTPException(status_code=404, detail="Paciente no encontrado")
    for key, value in data.model_dump(exclude_unset=True).items():
        setattr(paciente, key, value)
    paciente.actualizado_en = datetime.utcnow()
    session.add(paciente)
    session.commit()
    session.refresh(paciente)
    return paciente


@router.patch("/{paciente_id}/baja", response_model=PacienteRead)
def dar_baja_paciente(
    paciente_id: int,
    data: PacienteBaja,
    session: Session = Depends(get_session),
    _: Usuario = Depends(require_admin_o_fisio),
):
    """Baja lógica: el paciente nunca se elimina físicamente de la base de datos."""
    paciente = session.get(Paciente, paciente_id)
    if not paciente:
        raise HTTPException(status_code=404, detail="Paciente no encontrado")
    paciente.activo = False
    paciente.motivo_baja = data.motivo_baja
    paciente.fecha_baja = data.fecha_baja or date.today()
    session.add(paciente)
    session.commit()
    session.refresh(paciente)
    return paciente


@router.patch("/{paciente_id}/reactivar", response_model=PacienteRead)
def reactivar_paciente(
    paciente_id: int,
    session: Session = Depends(get_session),
    _: Usuario = Depends(require_admin_o_fisio),
):
    paciente = session.get(Paciente, paciente_id)
    if not paciente:
        raise HTTPException(status_code=404, detail="Paciente no encontrado")
    paciente.activo = True
    paciente.motivo_baja = None
    paciente.fecha_baja = None
    session.add(paciente)
    session.commit()
    session.refresh(paciente)
    return paciente
