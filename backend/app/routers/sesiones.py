from datetime import datetime, timedelta, time as dtime
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlmodel import Session, select
from app.core.database import get_session
from app.core.deps import require_admin_o_fisio, require_cualquiera
from app.models.usuario import Usuario
from app.models.sesion import Sesion, EstadoSesionEnum
from app.models.ficha import FichaTratamiento
from app.schemas.sesion import SesionCreate, SesionUpdate, SesionRead

router = APIRouter(prefix="/sesiones", tags=["Calendario / Sesiones"])

# --------------------------------------------------------------------
# Reglas de negocio del centro
# --------------------------------------------------------------------
# Horario de apertura: Lunes a Viernes, en dos franjas (mañana / tarde)
FRANJAS_APERTURA = [
    (dtime(8, 0), dtime(13, 30)),
    (dtime(15, 0), dtime(20, 30)),
]
MAX_SESIONES_SIMULTANEAS_POR_FISIO = 4


def _validar_horario_apertura(inicio: datetime, fin: datetime) -> None:
    if inicio.weekday() > 4:  # 0=lunes ... 6=domingo
        raise HTTPException(status_code=400, detail="El centro no abre los fines de semana (solo de lunes a viernes)")
    if inicio.date() != fin.date():
        raise HTTPException(status_code=400, detail="La sesión debe iniciar y finalizar dentro del mismo día")
    dentro_de_franja = any(
        inicio.time() >= franja_inicio and fin.time() <= franja_fin
        for franja_inicio, franja_fin in FRANJAS_APERTURA
    )
    if not dentro_de_franja:
        raise HTTPException(
            status_code=400,
            detail="La sesión debe estar dentro del horario de apertura: L-V 08:00-13:30 y 15:00-20:30",
        )


def _validar_no_pasado(inicio: datetime) -> None:
    if inicio < datetime.now():
        raise HTTPException(status_code=400, detail="No se pueden crear ni mover sesiones a una fecha/hora pasada")


def _validar_una_sesion_por_dia(
    session: Session, paciente_id: int, inicio: datetime, excluir_id: Optional[int] = None
) -> None:
    inicio_dia = inicio.replace(hour=0, minute=0, second=0, microsecond=0)
    fin_dia = inicio_dia + timedelta(days=1)
    query = select(Sesion).where(
        Sesion.paciente_id == paciente_id,
        Sesion.fecha_hora_inicio >= inicio_dia,
        Sesion.fecha_hora_inicio < fin_dia,
        Sesion.estado != EstadoSesionEnum.CANCELADA,
    )
    sesiones_dia = [s for s in session.exec(query).all() if s.id != excluir_id]
    if sesiones_dia:
        raise HTTPException(status_code=409, detail="El paciente ya tiene una sesión programada ese mismo día")


def _contar_solapamientos_fisio(
    session: Session, fisioterapeuta_id: Optional[int], inicio: datetime, fin: datetime, excluir_id: Optional[int] = None
) -> int:
    if not fisioterapeuta_id:
        return 0
    query = select(Sesion).where(
        Sesion.fisioterapeuta_id == fisioterapeuta_id,
        Sesion.estado != EstadoSesionEnum.CANCELADA,
    )
    candidatas = [s for s in session.exec(query).all() if s.id != excluir_id]
    contador = 0
    for s in candidatas:
        s_fin = s.fecha_hora_inicio + timedelta(minutes=s.duracion_minutos)
        if inicio < s_fin and fin > s.fecha_hora_inicio:
            contador += 1
    return contador


def _validar_sesion(
    session: Session,
    paciente_id: int,
    fisioterapeuta_id: Optional[int],
    inicio: datetime,
    duracion_minutos: int,
    excluir_id: Optional[int] = None,
) -> None:
    fin = inicio + timedelta(minutes=duracion_minutos)
    _validar_no_pasado(inicio)
    _validar_horario_apertura(inicio, fin)
    _validar_una_sesion_por_dia(session, paciente_id, inicio, excluir_id)
    if _contar_solapamientos_fisio(session, fisioterapeuta_id, inicio, fin, excluir_id) >= MAX_SESIONES_SIMULTANEAS_POR_FISIO:
        raise HTTPException(
            status_code=409,
            detail=f"El fisioterapeuta ya tiene {MAX_SESIONES_SIMULTANEAS_POR_FISIO} sesiones simultáneas en ese horario",
        )


# --------------------------------------------------------------------
# Endpoints
# --------------------------------------------------------------------
@router.post("", response_model=SesionRead, status_code=status.HTTP_201_CREATED)
def crear_sesion(
    data: SesionCreate,
    session: Session = Depends(get_session),
    _: Usuario = Depends(require_admin_o_fisio),
):
    _validar_sesion(session, data.paciente_id, data.fisioterapeuta_id, data.fecha_hora_inicio, data.duracion_minutos)

    sesion = Sesion(
        paciente_id=data.paciente_id,
        ficha_id=data.ficha_id,
        fisioterapeuta_id=data.fisioterapeuta_id,
        fecha_hora_inicio=data.fecha_hora_inicio,
        duracion_minutos=data.duracion_minutos,
        notas=data.notas,
        notificacion_enviada=False,
    )
    session.add(sesion)
    session.commit()
    session.refresh(sesion)

    if data.enviar_notificacion:
        # En producción: integrar servicio de email/SMS (p.ej. SendGrid, Twilio).
        sesion.notificacion_enviada = True
        session.add(sesion)
        session.commit()
        session.refresh(sesion)

    return sesion


@router.get("", response_model=List[SesionRead])
def listar_sesiones(
    desde: Optional[datetime] = Query(default=None),
    hasta: Optional[datetime] = Query(default=None),
    fisioterapeuta_id: Optional[int] = None,
    paciente_id: Optional[int] = None,
    estado: Optional[EstadoSesionEnum] = None,
    session: Session = Depends(get_session),
    current_user: Usuario = Depends(require_cualquiera),
):
    """Vista de agenda: filtra por rango de fechas para vistas diaria/semanal/mensual."""
    query = select(Sesion)
    if desde:
        query = query.where(Sesion.fecha_hora_inicio >= desde)
    if hasta:
        query = query.where(Sesion.fecha_hora_inicio <= hasta)
    if current_user.rol.value == "fisioterapeuta":
        query = query.where(Sesion.fisioterapeuta_id == current_user.id)
    elif fisioterapeuta_id:
        query = query.where(Sesion.fisioterapeuta_id == fisioterapeuta_id)
    if paciente_id:
        query = query.where(Sesion.paciente_id == paciente_id)
    if estado:
        query = query.where(Sesion.estado == estado)
    query = query.order_by(Sesion.fecha_hora_inicio)
    return session.exec(query).all()


@router.get("/{sesion_id}", response_model=SesionRead)
def obtener_sesion(
    sesion_id: int,
    session: Session = Depends(get_session),
    _: Usuario = Depends(require_cualquiera),
):
    sesion = session.get(Sesion, sesion_id)
    if not sesion:
        raise HTTPException(status_code=404, detail="Sesión no encontrada")
    return sesion


@router.put("/{sesion_id}", response_model=SesionRead)
def modificar_sesion(
    sesion_id: int,
    data: SesionUpdate,
    session: Session = Depends(get_session),
    _: Usuario = Depends(require_admin_o_fisio),
):
    sesion = session.get(Sesion, sesion_id)
    if not sesion:
        raise HTTPException(status_code=404, detail="Sesión no encontrada")

    nuevo_inicio = data.fecha_hora_inicio or sesion.fecha_hora_inicio
    nueva_duracion = data.duracion_minutos or sesion.duracion_minutos
    nuevo_fisio = data.fisioterapeuta_id if data.fisioterapeuta_id is not None else sesion.fisioterapeuta_id

    if data.fecha_hora_inicio or data.duracion_minutos or data.fisioterapeuta_id is not None:
        _validar_sesion(session, sesion.paciente_id, nuevo_fisio, nuevo_inicio, nueva_duracion, excluir_id=sesion_id)

    for key, value in data.model_dump(exclude_unset=True).items():
        setattr(sesion, key, value)
    sesion.actualizado_en = datetime.utcnow()
    session.add(sesion)
    session.commit()
    session.refresh(sesion)
    return sesion


@router.patch("/{sesion_id}/cancelar", response_model=SesionRead)
def cancelar_sesion(
    sesion_id: int,
    session: Session = Depends(get_session),
    _: Usuario = Depends(require_admin_o_fisio),
):
    sesion = session.get(Sesion, sesion_id)
    if not sesion:
        raise HTTPException(status_code=404, detail="Sesión no encontrada")
    sesion.estado = EstadoSesionEnum.CANCELADA
    session.add(sesion)
    session.commit()
    session.refresh(sesion)
    return sesion


@router.get("/disponibilidad/huecos", response_model=List[dict])
def franjas_libres(
    fisioterapeuta_id: int,
    fecha: datetime = Query(..., description="Día a consultar (se usa la fecha, ignorando la hora)"),
    duracion_minutos: int = 45,
    session: Session = Depends(get_session),
    _: Usuario = Depends(require_cualquiera),
):
    """Calcula franjas libres del día para un fisioterapeuta dentro del horario de apertura del centro."""
    huecos = []
    if fecha.weekday() > 4:
        return huecos

    paso = timedelta(minutes=duracion_minutos)
    query = select(Sesion).where(
        Sesion.fisioterapeuta_id == fisioterapeuta_id,
        Sesion.estado != EstadoSesionEnum.CANCELADA,
    )
    ocupadas = session.exec(query).all()

    for franja_inicio, franja_fin in FRANJAS_APERTURA:
        cursor = fecha.replace(hour=franja_inicio.hour, minute=franja_inicio.minute, second=0, microsecond=0)
        fin_franja = fecha.replace(hour=franja_fin.hour, minute=franja_fin.minute, second=0, microsecond=0)
        relevantes = sorted(
            [s for s in ocupadas if s.fecha_hora_inicio.date() == fecha.date()
             and s.fecha_hora_inicio >= cursor and s.fecha_hora_inicio < fin_franja],
            key=lambda s: s.fecha_hora_inicio,
        )
        for s in relevantes:
            while cursor + paso <= s.fecha_hora_inicio:
                huecos.append({"inicio": cursor.isoformat(), "fin": (cursor + paso).isoformat()})
                cursor += paso
            cursor = max(cursor, s.fecha_hora_inicio + timedelta(minutes=s.duracion_minutos))
        while cursor + paso <= fin_franja:
            huecos.append({"inicio": cursor.isoformat(), "fin": (cursor + paso).isoformat()})
            cursor += paso

    return huecos
