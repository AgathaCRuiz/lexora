"""
Serviço de autenticação.

Responsabilidades:
- Registrar novo usuário (valida email único, faz hash da senha)
- Login (valida credenciais, emite tokens)
- Refresh de token (valida refresh token, emite novo access token)
- Buscar usuário por ID (usado como dependency em rotas protegidas)

Por que colocar lógica aqui e não direto no router?
Routers devem ser finos — só lidar com HTTP (request/response).
A lógica de negócio aqui pode ser testada sem simular requests.
"""

from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from fastapi import HTTPException, status
from app.models.models import User
from app.schemas.schemas import RegisterRequest, LoginRequest, TokenResponse, UserResponse
from app.core.security import (
    hash_password, verify_password,
    create_access_token, create_refresh_token, decode_token,
)


async def register_user(db: AsyncSession, payload: RegisterRequest) -> UserResponse:
    """
    Registra um novo usuário.
    Verifica se o email já existe antes de criar.
    """
    # Verifica duplicidade de email
    existing = await db.execute(select(User).where(User.email == payload.email))
    if existing.scalar_one_or_none():
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Email já cadastrado",
        )

    user = User(
        email=payload.email,
        name=payload.name,
        hashed_password=hash_password(payload.password),
        settings={
            "daily_goal": 20,
            "timezone": "America/Sao_Paulo",
            "notifications": True,
            "theme": "light",
        },
    )
    db.add(user)
    await db.flush()  # flush gera o ID sem commitar — o commit é feito pelo get_db()

    return UserResponse.model_validate(user)


async def login_user(db: AsyncSession, payload: LoginRequest) -> TokenResponse:
    """
    Autentica um usuário e retorna par de tokens JWT.

    Por que dois tokens?
    - access_token: vida curta (30min), usado em cada request
    - refresh_token: vida longa (30 dias), só usado para renovar o access
    Isso limita a janela de ataque se um access token for comprometido.
    """
    result = await db.execute(select(User).where(User.email == payload.email))
    user = result.scalar_one_or_none()

    # Mensagem genérica — não revela se o email existe ou não
    if not user or not verify_password(payload.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Email ou senha incorretos",
        )

    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Conta desativada",
        )

    token_data = {"sub": user.id, "email": user.email}
    return TokenResponse(
        access_token=create_access_token(token_data),
        refresh_token=create_refresh_token(token_data),
    )


async def refresh_tokens(db: AsyncSession, refresh_token: str) -> TokenResponse:
    """Valida o refresh token e emite novos tokens."""
    try:
        payload = decode_token(refresh_token)
        if payload.get("type") != "refresh":
            raise ValueError("Tipo inválido")
        user_id: str = payload["sub"]
    except (ValueError, KeyError) as e:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Refresh token inválido ou expirado",
        ) from e

    result = await db.execute(select(User).where(User.id == user_id))
    user = result.scalar_one_or_none()
    if not user or not user.is_active:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Usuário não encontrado")

    token_data = {"sub": user.id, "email": user.email}
    return TokenResponse(
        access_token=create_access_token(token_data),
        refresh_token=create_refresh_token(token_data),
    )


async def get_user_by_id(db: AsyncSession, user_id: str) -> User:
    """Busca usuário por ID. Levanta 404 se não encontrado."""
    result = await db.execute(select(User).where(User.id == user_id))
    user = result.scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Usuário não encontrado")
    return user
