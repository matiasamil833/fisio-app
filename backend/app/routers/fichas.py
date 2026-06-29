from datetime import date
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from sqlmodel import Session, select
from app.core.database import get_session
from app.core.deps import require_admin_o_fisio, require_cualquiera
from app.models.usuario import Usuario
from app.models.ficha import FichaTratamiento, EstadoFichaEnum
from app.schemas.ficha import FichaCreate, FichaUpdate, FichaRenovar, FichaCerrar, FichaRead

router = APIRouter(prefix="/fichas", tags=["Fichas de Tratamiento"])


@router.post("", response_model=FichaRead, status_code=status.HTTP_201_CREATED)
def crear_ficha(
    data: FichaCreate,
    session: Session = Depends(get_session),
    _: Usuario = Depends(require_admin_o_fisio),
):
    payload = data.model_dump()
    if payload.get("fecha_inicio") is None:
        payload["fecha_inicio"] = date.today()
    ficha = FichaTratamiento(**payload)
    session.add(ficha)
    session.commit()
    session.refresh(ficha)
    return ficha


@router.get("", response_model=List[FichaRead])
def listar_fichas(
    paciente_id: Optional[int] = None,
    estado: Optional[EstadoFichaEnum] = None,
    skip: int = 0,
    limit: int = 100,
    session: Session = Depends(get_session),
    current_user: Usuario = Depends(require_cualquiera),
):
    query = select(FichaTratamiento)
    if paciente_id:
        query = query.where(FichaTratamiento.paciente_id == paciente_id)
    if estado:
        query = query.where(FichaTratamiento.estado == estado)
    if current_user.rol.value == "fisioterapeuta":
        query = query.where(FichaTratamiento.fisioterapeuta_id == current_user.id)
    query = query.offset(skip).limit(limit)
    return session.exec(query).all()


@router.get("/{ficha_id}", response_model=FichaRead)
def obtener_ficha(
    ficha_id: int,
    session: Session = Depends(get_session),
    _: Usuario = Depends(require_cualquiera),
):
    ficha = session.get(FichaTratamiento, ficha_id)
    if not ficha:
        raise HTTPException(status_code=404, detail="Ficha no encontrada")
    return ficha


@router.put("/{ficha_id}", response_model=FichaRead)
def actualizar_ficha(
    ficha_id: int,
    data: FichaUpdate,
    session: Session = Depends(get_session),
    _: Usuario = Depends(require_admin_o_fisio),
):
    ficha = session.get(FichaTratamiento, ficha_id)
    if not ficha:
        raise HTTPException(status_code=404, detail="Ficha no encontrada")
    if ficha.estado == EstadoFichaEnum.CERRADA:
        raise HTTPException(status_code=400, detail="No se puede modificar una ficha cerrada")
    for key, value in data.model_dump(exclude_unset=True).items():
        setattr(ficha, key, value)
    from datetime import datetime
    ficha.actualizado_en = datetime.utcnow()
    session.add(ficha)
    session.commit()
    session.refresh(ficha)
    return ficha


@router.patch("/{ficha_id}/renovar", response_model=FichaRead)
def renovar_ficha(
    ficha_id: int,
    data: FichaRenovar,
    session: Session = Depends(get_session),
    _: Usuario = Depends(require_admin_o_fisio),
):
    ficha = session.get(FichaTratamiento, ficha_id)
    if not ficha:
        raise HTTPException(status_code=404, detail="Ficha no encontrada")
    if ficha.estado == EstadoFichaEnum.CERRADA:
        raise HTTPException(status_code=400, detail="No se puede renovar una ficha cerrada")

    ficha.sesiones_previstas += data.sesiones_adicionales
    if data.objetivos_adicionales:
        ficha.objetivos_adicionales = (
            f"{ficha.objetivos_adicionales}\n{data.objetivos_adicionales}"
            if ficha.objetivos_adicionales
            else data.objetivos_adicionales
        )
    ficha.fecha_renovacion = data.fecha_renovacion or date.today()
    session.add(ficha)
    session.commit()
    session.refresh(ficha)
    return ficha


@router.patch("/{ficha_id}/cerrar", response_model=FichaRead)
def cerrar_ficha(
    ficha_id: int,
    data: FichaCerrar,
    session: Session = Depends(get_session),
    _: Usuario = Depends(require_admin_o_fisio),
):
    ficha = session.get(FichaTratamiento, ficha_id)
    if not ficha:
        raise HTTPException(status_code=404, detail="Ficha no encontrada")
    if ficha.estado == EstadoFichaEnum.CERRADA:
        raise HTTPException(status_code=400, detail="La ficha ya está cerrada")

    ficha.estado = EstadoFichaEnum.CERRADA
    ficha.resultado = data.resultado
    ficha.motivo_cierre = data.motivo_cierre
    ficha.fecha_cierre = data.fecha_cierre or date.today()
    session.add(ficha)
    session.commit()
    session.refresh(ficha)
    return ficha
