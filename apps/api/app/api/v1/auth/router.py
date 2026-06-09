from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import get_current_user_id
from app.schemas.schemas import (
    RegisterRequest, LoginRequest, TokenResponse,
    RefreshRequest, UserResponse, ApiResponse
)
from app.services import auth_service

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post("/register", response_model=ApiResponse[UserResponse], status_code=201)
async def register(payload: RegisterRequest, db: AsyncSession = Depends(get_db)):
    """
    Registra um novo usuário.
    Retorna os dados do usuário criado (sem senha).
    """
    user = await auth_service.register_user(db, payload)
    return ApiResponse(data=user, message="Conta criada com sucesso!")


@router.post("/login", response_model=ApiResponse[TokenResponse])
async def login(payload: LoginRequest, db: AsyncSession = Depends(get_db)):
    """
    Autentica o usuário e retorna access + refresh tokens.
    O access token deve ser enviado no header: Authorization: Bearer <token>
    """
    tokens = await auth_service.login_user(db, payload)
    return ApiResponse(data=tokens)


@router.post("/refresh", response_model=ApiResponse[TokenResponse])
async def refresh(payload: RefreshRequest, db: AsyncSession = Depends(get_db)):
    """Renova o access token usando o refresh token."""
    tokens = await auth_service.refresh_tokens(db, payload.refresh_token)
    return ApiResponse(data=tokens)


@router.get("/me", response_model=ApiResponse[UserResponse])
async def get_me(
    user_id: str = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    """Retorna os dados do usuário autenticado."""
    user = await auth_service.get_user_by_id(db, user_id)
    return ApiResponse(data=UserResponse.model_validate(user))

@router.patch("/me", response_model=ApiResponse[UserResponse])
async def update_me(
    payload: dict,
    user_id: str = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    """Atualiza as settings do usuário autenticado."""
    from sqlalchemy import select
    from app.models.models import User

    result = await db.execute(select(User).where(User.id == user_id))
    user = result.scalar_one_or_none()
    if not user:
        from fastapi import HTTPException, status
        raise HTTPException(status_code=404, detail="Usuário não encontrado")

    # Merge das settings — não sobrescreve tudo, só atualiza os campos enviados
    current_settings = user.settings or {}
    user.settings = {**current_settings, **payload.get("settings", {})}

    await db.flush()
    return ApiResponse(data=UserResponse.model_validate(user))