from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import get_current_user_id
from app.schemas.schemas import (
    ReviewRequest, ReviewResponse,
    SessionSubmit, OverallStatsResponse,
    DailyStatsResponse, ApiResponse
)
from app.services import study_service

# ─── Study ────────────────────────────────────────────────────────────────────
study_router = APIRouter(prefix="/study", tags=["study"])


@study_router.post("/review", response_model=ApiResponse[ReviewResponse])
async def submit_review(
    payload: ReviewRequest,
    user_id: str = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    """
    Processa a avaliação de um card (rating 1-4).
    O FSRS calcula e salva a próxima data de revisão.
    Retorna a nova data agendada para o frontend exibir feedback.
    """
    result = await study_service.submit_review(db, user_id, payload)
    return ApiResponse(data=result)


@study_router.post("/session", response_model=ApiResponse[dict])
async def submit_session(
    payload: SessionSubmit,
    user_id: str = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    """
    Submete os resultados de uma sessão completa de uma vez.
    Alternativa ao submit individual — use ao final da sessão.
    """
    summary = await study_service.submit_session(db, user_id, payload)
    return ApiResponse(data=summary, message="Sessão salva!")


# ─── Analytics ───────────────────────────────────────────────────────────────
analytics_router = APIRouter(prefix="/analytics", tags=["analytics"])


@analytics_router.get("/overview", response_model=ApiResponse[OverallStatsResponse])
async def get_overview(
    user_id: str = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    """
    Retorna métricas gerais: totais, streak, taxa de acerto.
    Usado nos cards do dashboard.
    """
    stats = await study_service.get_overall_stats(db, user_id)
    return ApiResponse(data=stats)


@analytics_router.get("/daily", response_model=ApiResponse[list[DailyStatsResponse]])
async def get_daily(
    days: int = Query(default=30, ge=7, le=365),
    user_id: str = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    """
    Retorna estatísticas por dia dos últimos N dias.
    Usado para o gráfico de barras e heatmap de atividade.
    """
    stats = await study_service.get_daily_stats(db, user_id, days)
    return ApiResponse(data=stats)
