from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlmodel import Session, select
from app.core.database import get_session
from app.core.deps import require_cualquiera
from app.models.usuario import Usuario
from app.models.asistencia import Asistencia, EstadoAsistenciaEnum
from app.models.sesion import Sesion, EstadoSesionEnum
from app.models.ficha import FichaTratamiento
from app.schemas.asistencia import AsistenciaCreate, AsistenciaUpdate, AsistenciaRead

router = APIRouter(prefix="/asistencias", tags=["Control de Asistencia"])


def _validar_horas(estado: EstadoAsistenciaEnum, hora_entrada, hora_salida) -> None:
    """Si el paciente asistió, las horas de entrada y salida son obligatorias.
    En cualquier otro estado (no_asistio / cancelo) no deben informarse."""
    if estado == EstadoAsistenciaEnum.ASISTIO:
        if not hora_entrada or not hora_salida:
            raise HTTPException(
                status_code=400,
                detail="Si el estado es 'asistió' son obligatorias la hora de entrada y la hora de salida",
            )
    else:
        if hora_entrada or hora_salida:
            raise HTTPException(
                status_code=400,
                detail="Las horas de entrada/salida solo se informan cuando el estado es 'asistió'",
            )


@router.post("", response_model=AsistenciaRead, status_code=status.HTTP_201_CREATED)
def fichar_asistencia(
    data: AsistenciaCreate,
    session: Session = Depends(get_session),
    current_user: Usuario = Depends(require_cualquiera),
):
    sesion = session.get(Sesion, data.sesion_id)
    if not sesion:
        raise HTTPException(status_code=404, detail="Sesión no encontrada")

    existente = session.exec(select(Asistencia).where(Asistencia.sesion_id == data.sesion_id)).first()
    if existente:
        raise HTTPException(status_code=400, detail="Ya existe un registro de asistencia para esta sesión")

    _validar_horas(data.estado, data.hora_entrada, data.hora_salida)

    asistencia = Asistencia(**data.model_dump(), registrado_por_id=current_user.id)
    session.add(asistencia)

    # Sincroniza el estado de la sesión y el contador de sesiones realizadas en la ficha
    if data.estado == EstadoAsistenciaEnum.ASISTIO:
        sesion.estado = EstadoSesionEnum.REALIZADA
        if sesion.ficha_id:
            ficha = session.get(FichaTratamiento, sesion.ficha_id)
            if ficha:
                ficha.sesiones_realizadas += 1
                session.add(ficha)
    elif data.estado == EstadoAsistenciaEnum.NO_ASISTIO:
        sesion.estado = EstadoSesionEnum.NO_ASISTIO
    elif data.estado == EstadoAsistenciaEnum.CANCELO:
        sesion.estado = EstadoSesionEnum.CANCELADA

    session.add(sesion)
    session.commit()
    session.refresh(asistencia)
    return asistencia


@router.get("", response_model=List[AsistenciaRead])
def listar_asistencias(
    sesion_id: int | None = None,
    estado: EstadoAsistenciaEnum | None = None,
    session: Session = Depends(get_session),
    _: Usuario = Depends(require_cualquiera),
):
    query = select(Asistencia)
    if sesion_id:
        query = query.where(Asistencia.sesion_id == sesion_id)
    if estado:
        query = query.where(Asistencia.estado == estado)
    return session.exec(query).all()


@router.get("/{asistencia_id}", response_model=AsistenciaRead)
def obtener_asistencia(
    asistencia_id: int,
    session: Session = Depends(get_session),
    _: Usuario = Depends(require_cualquiera),
):
    asistencia = session.get(Asistencia, asistencia_id)
    if not asistencia:
        raise HTTPException(status_code=404, detail="Registro de asistencia no encontrado")
    return asistencia


@router.put("/{asistencia_id}", response_model=AsistenciaRead)
def actualizar_asistencia(
    asistencia_id: int,
    data: AsistenciaUpdate,
    session: Session = Depends(get_session),
    _: Usuario = Depends(require_cualquiera),
):
    asistencia = session.get(Asistencia, asistencia_id)
    if not asistencia:
        raise HTTPException(status_code=404, detail="Registro de asistencia no encontrado")
    payload = data.model_dump(exclude_unset=True)
    estado_final = payload.get("estado", asistencia.estado)
    hora_entrada_final = payload.get("hora_entrada", asistencia.hora_entrada)
    hora_salida_final = payload.get("hora_salida", asistencia.hora_salida)
    _validar_horas(estado_final, hora_entrada_final, hora_salida_final)

    for key, value in payload.items():
        setattr(asistencia, key, value)
    session.add(asistencia)
    session.commit()
    session.refresh(asistencia)
    return asistencia
