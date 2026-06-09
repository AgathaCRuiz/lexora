"""
Entry point da aplicação FastAPI — Lexora API.

Por que organizar assim?
- create_app() como factory function: permite criar instâncias separadas
  para testes (padrão de projetos FastAPI de mercado)
- Lifespan context manager: substitui @app.on_event deprecated
  Garante que a conexão com o banco é testada no startup
- Routers separados por domínio: cada módulo tem suas rotas,
  facilitando manutenção e testes isolados
"""

from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware

from app.core.config import settings
from app.core.database import engine, Base

# Importa todos os models para o Alembic detectar (mesmo que não use direto aqui)
from app.models import models  # noqa: F401

# Routers
from app.api.v1.auth.router import router as auth_router
from app.api.v1.decks.router import router as decks_router
from app.api.v1.study.router import study_router, analytics_router
from app.api.v1.ai.router import router as ai_router


@asynccontextmanager
async def lifespan(app: FastAPI):
    """
    Código executado no startup e shutdown da aplicação.
    Em desenvolvimento: cria as tabelas automaticamente.
    Em produção: usar Alembic para migrations controladas.
    """
    # Startup
    if settings.ENVIRONMENT == "development":
        async with engine.begin() as conn:
            # Cria tabelas que não existem — não derruba as existentes
            await conn.run_sync(Base.metadata.create_all)
        print(f"✅ [{settings.APP_NAME}] Tabelas sincronizadas")

    print(f"🚀 [{settings.APP_NAME}] v{settings.APP_VERSION} iniciado — {settings.ENVIRONMENT}")
    yield

    # Shutdown
    await engine.dispose()
    print(f"👋 [{settings.APP_NAME}] Encerrado")


def create_app() -> FastAPI:
    app = FastAPI(
        title=settings.APP_NAME,
        version=settings.APP_VERSION,
        description="API do Lexora — plataforma inteligente de estudos com flashcards e IA",
        docs_url="/docs",        # Swagger UI
        redoc_url="/redoc",      # ReDoc (alternativa)
        lifespan=lifespan,
    )

    # ─── Middlewares ──────────────────────────────────────────────────────────

    # CORS — permite que o frontend (localhost:3000) acesse a API
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.ALLOWED_ORIGINS,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    # Gzip — comprime respostas grandes (listas de cards, analytics)
    # Reduz bandwidth em ~60-80% para JSON
    app.add_middleware(GZipMiddleware, minimum_size=1000)

    # ─── Routers ──────────────────────────────────────────────────────────────
    prefix = settings.API_V1_PREFIX

    app.include_router(auth_router,      prefix=prefix)
    app.include_router(decks_router,     prefix=prefix)
    app.include_router(study_router,     prefix=prefix)
    app.include_router(analytics_router, prefix=prefix)
    app.include_router(ai_router,        prefix=prefix)

    # ─── Health check ─────────────────────────────────────────────────────────
    @app.get("/health", tags=["health"])
    async def health():
        """Endpoint de health check — usado por load balancers e monitoring."""
        return {"status": "ok", "version": settings.APP_VERSION}

    return app


# Instância da aplicação
app = create_app()
