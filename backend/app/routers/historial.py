import os
import uuid
from typing import List
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, status
from sqlmodel import Session, select
from app.core.database import get_session
from app.core.deps import get_current_user, require_admin_o_fisio, require_cualquiera
from app.core.config import settings
from app.models.usuario import Usuario
from app.models.historial import HistorialClinico, Adjunto
from app.schemas.historial import HistorialCreate, HistorialUpdate, HistorialRead, AdjuntoRead

router = APIRouter(prefix="/historial", tags=["Historial Clínico"])

ALLOWED_MIME = {"application/pdf", "image/png", "image/jpeg", "image/jpg"}


@router.post("", response_model=HistorialRead, status_code=status.HTTP_201_CREATED)
def crear_evento(
    data: HistorialCreate,
    session: Session = Depends(get_session),
    current_user: Usuario = Depends(require_admin_o_fisio),
):
    evento = HistorialClinico(**data.model_dump(), autor_id=current_user.id)
    session.add(evento)
    session.commit()
    session.refresh(evento)
    return evento


@router.get("/paciente/{paciente_id}", response_model=List[HistorialRead])
def listar_historial_paciente(
    paciente_id: int,
    session: Session = Depends(get_session),
    _: Usuario = Depends(require_cualquiera),
):
    query = (
        select(HistorialClinico)
        .where(HistorialClinico.paciente_id == paciente_id)
        .order_by(HistorialClinico.fecha_evento.desc())
    )
    return session.exec(query).all()


@router.get("/{evento_id}", response_model=HistorialRead)
def obtener_evento(
    evento_id: int,
    session: Session = Depends(get_session),
    _: Usuario = Depends(require_cualquiera),
):
    evento = session.get(HistorialClinico, evento_id)
    if not evento:
        raise HTTPException(status_code=404, detail="Evento de historial no encontrado")
    return evento


@router.put("/{evento_id}", response_model=HistorialRead)
def actualizar_evento(
    evento_id: int,
    data: HistorialUpdate,
    session: Session = Depends(get_session),
    _: Usuario = Depends(require_admin_o_fisio),
):
    evento = session.get(HistorialClinico, evento_id)
    if not evento:
        raise HTTPException(status_code=404, detail="Evento de historial no encontrado")
    for key, value in data.model_dump(exclude_unset=True).items():
        setattr(evento, key, value)
    session.add(evento)
    session.commit()
    session.refresh(evento)
    return evento


@router.delete("/{evento_id}", status_code=status.HTTP_204_NO_CONTENT)
def eliminar_evento(
    evento_id: int,
    session: Session = Depends(get_session),
    _: Usuario = Depends(require_admin_o_fisio),
):
    evento = session.get(HistorialClinico, evento_id)
    if not evento:
        raise HTTPException(status_code=404, detail="Evento de historial no encontrado")
    session.delete(evento)
    session.commit()


@router.post("/{evento_id}/adjuntos", response_model=AdjuntoRead, status_code=status.HTTP_201_CREATED)
async def subir_adjunto(
    evento_id: int,
    archivo: UploadFile = File(...),
    session: Session = Depends(get_session),
    _: Usuario = Depends(require_admin_o_fisio),
):
    evento = session.get(HistorialClinico, evento_id)
    if not evento:
        raise HTTPException(status_code=404, detail="Evento de historial no encontrado")
    if archivo.content_type not in ALLOWED_MIME:
        raise HTTPException(status_code=400, detail="Tipo de archivo no permitido (solo PDF/JPG/PNG)")

    os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
    nombre_unico = f"{uuid.uuid4().hex}_{archivo.filename}"
    ruta = os.path.join(settings.UPLOAD_DIR, nombre_unico)
    contenido = await archivo.read()
    with open(ruta, "wb") as f:
        f.write(contenido)

    adjunto = Adjunto(
        historial_id=evento_id,
        nombre_archivo=archivo.filename,
        ruta_archivo=ruta,
        tipo_mime=archivo.content_type,
    )
    session.add(adjunto)
    session.commit()
    session.refresh(adjunto)
    return adjunto
