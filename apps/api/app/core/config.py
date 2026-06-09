from pydantic_settings import BaseSettings, SettingsConfigDict
from functools import lru_cache


class Settings(BaseSettings):
    """
    Configurações centrais da aplicação.

    Por que pydantic-settings?
    - Lê automaticamente de variáveis de ambiente e arquivo .env
    - Valida tipos em tempo de inicialização (falha rápido se falta algo)
    - Uma fonte de verdade para toda config — sem os.getenv espalhados
    """

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
    )

    # App
    APP_NAME: str = "Lexora API"
    APP_VERSION: str = "0.1.0"
    DEBUG: bool = False
    ENVIRONMENT: str = "development"

    # API
    API_V1_PREFIX: str = "/api/v1"

    # CORS — lista de origens permitidas
    # Em produção: substituir pelo domínio real
    ALLOWED_ORIGINS: list[str] = [
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ]

    # Banco de dados
    # asyncpg para operações async — nunca bloqueia o event loop
    DATABASE_URL: str = "postgresql+asyncpg://postgres:postgres@localhost:5432/lexora"

    # JWT
    SECRET_KEY: str = "TROQUE-ISSO-POR-UM-SECRET-FORTE-EM-PRODUCAO"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 30
    REFRESH_TOKEN_EXPIRE_DAYS: int = 30

    # IA — Groq (OpenAI-compatible, gratuito com limites generosos)
    GROQ_API_KEY: str = ""
    GROQ_MODEL: str = "llama-3.3-70b-versatile"  # Modelo rápido e gratuito da Groq

    # Upload de arquivos
    MAX_UPLOAD_SIZE_MB: int = 20
    UPLOAD_DIR: str = "./uploads"

    # FSRS — parâmetros padrão do algoritmo
    # desired_retention: 0.9 = queremos lembrar 90% dos cards na revisão
    FSRS_DESIRED_RETENTION: float = 0.9


@lru_cache
def get_settings() -> Settings:
    """
    Retorna instância única de Settings (singleton via cache).
    lru_cache garante que o arquivo .env é lido apenas uma vez.
    Em testes: podemos sobrescrever chamando get_settings.cache_clear()
    """
    return Settings()


# Instância global para importar diretamente
settings = get_settings()
