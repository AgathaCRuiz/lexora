from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine
from sqlalchemy.orm import DeclarativeBase
from app.core.config import settings


# Engine assíncrono — nunca usa threads, opera no event loop do FastAPI
# pool_pre_ping=True: testa conexão antes de usar (evita erros de conexão stale)
# pool_size=10: número de conexões mantidas abertas
# max_overflow=20: conexões extras que podem ser criadas sob alta carga
engine = create_async_engine(
    settings.DATABASE_URL,
    echo=settings.DEBUG,       # loga SQL gerado em modo debug
    pool_pre_ping=True,
    pool_size=10,
    max_overflow=20,
)

# SessionFactory — cria sessões async sob demanda
# expire_on_commit=False: objetos não expiram ao fazer commit
# (importante em FastAPI onde acessamos atributos após o commit)
AsyncSessionLocal = async_sessionmaker(
    engine,
    class_=AsyncSession,
    expire_on_commit=False,
)


class Base(DeclarativeBase):
    """
    Classe base para todos os models SQLAlchemy.
    Todos os models herdam daqui para o Alembic detectar
    as tabelas e gerar migrations automaticamente.
    """
    pass


async def get_db() -> AsyncSession:
    """
    Dependency injection do FastAPI para sessão do banco.

    Uso nos routers:
        async def my_route(db: AsyncSession = Depends(get_db)):
            ...

    O 'async with' garante que a sessão é fechada mesmo em caso de erro.
    Por que não usar yield diretamente? O async with gerencia rollback
    automático se uma exceção ocorrer antes do commit.
    """
    async with AsyncSessionLocal() as session:
        try:
            yield session
            await session.commit()
        except Exception:
            await session.rollback()
            raise
        finally:
            await session.close()
