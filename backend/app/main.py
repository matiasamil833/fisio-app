from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.exceptions import RequestValidationError
from starlette.exceptions import HTTPException as StarletteHTTPException
from fastapi.responses import JSONResponse

from app.core.config import settings
from app.core.database import init_db
from app.routers import auth, usuarios, pacientes, historial, fichas, sesiones, asistencias

app = FastAPI(
    title=settings.PROJECT_NAME,
    version="1.0.0",
    description="API REST para la gestión integral de un centro de fisioterapia: "
                 "pacientes, historial clínico, fichas de tratamiento, calendario y asistencia.",
    openapi_url=f"{settings.API_V1_STR}/openapi.json",
    docs_url=f"{settings.API_V1_STR}/docs",
    redoc_url=f"{settings.API_V1_STR}/redoc",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.BACKEND_CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.exception_handler(StarletteHTTPException)
async def http_exception_handler(request, exc: StarletteHTTPException):
    return JSONResponse(status_code=exc.status_code, content={"detail": exc.detail})


@app.exception_handler(RequestValidationError)
async def validation_exception_handler(request, exc: RequestValidationError):
    return JSONResponse(
        status_code=422,
        content={"detail": "Error de validación", "errores": exc.errors()},
    )


@app.on_event("startup")
def on_startup():
    # En producción, gestionar el esquema con Alembic en vez de create_all.
    init_db()


@app.get("/", tags=["Salud"])
def health_check():
    return {"status": "ok", "service": settings.PROJECT_NAME}


app.include_router(auth.router, prefix=settings.API_V1_STR)
app.include_router(usuarios.router, prefix=settings.API_V1_STR)
app.include_router(pacientes.router, prefix=settings.API_V1_STR)
app.include_router(historial.router, prefix=settings.API_V1_STR)
app.include_router(fichas.router, prefix=settings.API_V1_STR)
app.include_router(sesiones.router, prefix=settings.API_V1_STR)
app.include_router(asistencias.router, prefix=settings.API_V1_STR)
