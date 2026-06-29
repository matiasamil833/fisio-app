"""
Script de inicialización: crea el usuario administrador por defecto.
Ejecutar con: python -m app.scripts.seed
"""
from sqlmodel import Session, select
from app.core.database import engine, init_db
from app.core.security import hash_password
from app.models.usuario import Usuario, RolEnum

ADMIN_EMAIL = "admin@fisiocentro.com"
ADMIN_PASSWORD = "Admin123!"


def run():
    init_db()
    with Session(engine) as session:
        existe = session.exec(select(Usuario).where(Usuario.email == ADMIN_EMAIL)).first()
        if existe:
            print("El usuario administrador ya existe.")
            return
        admin = Usuario(
            nombre="Administrador",
            apellidos="Sistema",
            email=ADMIN_EMAIL,
            hashed_password=hash_password(ADMIN_PASSWORD),
            rol=RolEnum.ADMIN,
        )
        session.add(admin)
        session.commit()
        print(f"Usuario administrador creado -> email: {ADMIN_EMAIL} / password: {ADMIN_PASSWORD}")
        print("¡IMPORTANTE! Cambia esta contraseña inmediatamente en producción.")


if __name__ == "__main__":
    run()
