"""
Serviço de estudo — processa revisões e salva logs para analytics.

Fluxo de uma revisão:
  1. Usuário avalia um card (rating 1-4)
  2. Buscamos o estado FSRS atual do card (ou criamos se for a primeira vez)
  3. Aplicamos o algoritmo FSRS → obtemos novos valores
  4. Salvamos/atualizamos o CardReview no banco
  5. Criamos um ReviewLog imutável (base dos analytics)
  6. Retornamos a próxima data agendada para o frontend mostrar
"""

from datetime import datetime, timezone, timedelta
from collections import defaultdict
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, and_, extract
from fastapi import HTTPException, status

from app.models.models import Flashcard, CardReview, ReviewLog, Deck
from app.schemas.schemas import ReviewRequest, ReviewResponse, SessionSubmit, OverallStatsResponse, DailyStatsResponse
from app.services.fsrs_service import process_review


async def submit_review(
    db: AsyncSession,
    user_id: str,
    payload: ReviewRequest,
) -> ReviewResponse:
    """
    Processa uma única revisão de card.
    Atualiza estado FSRS e salva log para analytics.
    """
    # Busca o card e verifica que existe
    card_result = await db.execute(
        select(Flashcard).where(Flashcard.id == payload.flashcard_id)
    )
    card = card_result.scalar_one_or_none()
    if not card:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Card não encontrado")

    # Busca estado FSRS atual (pode ser None se nunca revisado)
    review_result = await db.execute(
        select(CardReview).where(
            and_(
                CardReview.user_id == user_id,
                CardReview.flashcard_id == payload.flashcard_id,
            )
        )
    )
    current_review = review_result.scalar_one_or_none()

    # Aplica o algoritmo FSRS
    new_state = process_review(card, current_review, payload.rating)

    # Cria ou atualiza o CardReview
    if current_review is None:
        current_review = CardReview(
            user_id=user_id,
            flashcard_id=payload.flashcard_id,
            reps=1,
            lapses=new_state["lapses_delta"],
        )
        db.add(current_review)
    else:
        current_review.reps += 1
        current_review.lapses += new_state["lapses_delta"]

    current_review.stability   = new_state["stability"]
    current_review.difficulty  = new_state["difficulty"]
    current_review.state       = new_state["state"]
    current_review.step        = new_state["step"]
    current_review.due         = new_state["due"]
    current_review.last_review = new_state["last_review"]

    # Salva log imutável para analytics
    log = ReviewLog(
        user_id=user_id,
        flashcard_id=payload.flashcard_id,
        deck_id=card.deck_id,
        rating=payload.rating,
        response_time_ms=payload.response_time_ms,
    )
    db.add(log)
    await db.flush()

    return ReviewResponse(
        flashcard_id=payload.flashcard_id,
        next_due=new_state["due"],
        scheduled_days=new_state["scheduled_days"],
        state=new_state["state"],
        stability=new_state["stability"],
    )


async def submit_session(
    db: AsyncSession,
    user_id: str,
    payload: SessionSubmit,
) -> dict:
    """
    Processa todos os resultados de uma sessão de uma vez.
    Retorna um resumo com acertos, erros e tempo.
    """
    results = []
    for review_req in payload.results:
        result = await submit_review(db, user_id, review_req)
        results.append(result)

    correct = sum(1 for r in payload.results if r.rating >= 3)
    wrong   = len(payload.results) - correct

    return {
        "cards_reviewed": len(payload.results),
        "correct": correct,
        "wrong": wrong,
        "accuracy": round(correct / len(payload.results), 2) if payload.results else 0,
        "duration_ms": payload.duration_ms,
    }


# ─── Analytics ───────────────────────────────────────────────────────────────

async def get_overall_stats(db: AsyncSession, user_id: str) -> OverallStatsResponse:
    """Métricas gerais do usuário — exibidas no dashboard."""

    # Total de decks
    decks_result = await db.execute(
        select(func.count()).select_from(Deck).where(Deck.user_id == user_id)
    )
    total_decks = decks_result.scalar() or 0

    # Total de cards (somando card_count de todos os decks)
    cards_result = await db.execute(
        select(func.sum(Deck.card_count)).where(Deck.user_id == user_id)
    )
    total_cards = cards_result.scalar() or 0

    # Total de revisões
    reviews_result = await db.execute(
        select(func.count()).select_from(ReviewLog).where(ReviewLog.user_id == user_id)
    )
    total_reviews = reviews_result.scalar() or 0

    # Taxa média de acerto (rating >= 3 = acerto)
    correct_result = await db.execute(
        select(func.count()).select_from(ReviewLog).where(
            and_(ReviewLog.user_id == user_id, ReviewLog.rating >= 3)
        )
    )
    correct_count = correct_result.scalar() or 0
    avg_correct = round(correct_count / total_reviews, 3) if total_reviews > 0 else 0.0

    # Cards gerados por IA
    ai_result = await db.execute(
        select(func.count()).select_from(Flashcard).join(
            Deck, Flashcard.deck_id == Deck.id
        ).where(
            and_(Deck.user_id == user_id, Flashcard.ai_generated == True)
        )
    )
    ai_cards = ai_result.scalar() or 0

    # Streak atual — dias consecutivos com pelo menos 1 revisão
    current_streak = await _calculate_streak(db, user_id)
    longest_streak = await _calculate_longest_streak(db, user_id)

    return OverallStatsResponse(
        total_cards=total_cards,
        total_decks=total_decks,
        total_reviews=total_reviews,
        current_streak=current_streak,
        longest_streak=longest_streak,
        average_correct_rate=avg_correct,
        total_study_time_minutes=0,   # implementar quando tivermos duration nos logs
        cards_created_by_ai=ai_cards,
    )


async def get_daily_stats(
    db: AsyncSession, user_id: str, days: int = 30
) -> list[DailyStatsResponse]:
    """
    Retorna estatísticas diárias dos últimos N dias.
    Usado para o gráfico de barras e heatmap de atividade.
    """
    since = datetime.now(timezone.utc) - timedelta(days=days)

    result = await db.execute(
        select(ReviewLog).where(
            and_(ReviewLog.user_id == user_id, ReviewLog.reviewed_at >= since)
        ).order_by(ReviewLog.reviewed_at)
    )
    logs = result.scalars().all()

    # Agrupa por dia
    by_day: dict[str, list[ReviewLog]] = defaultdict(list)
    for log in logs:
        date_str = log.reviewed_at.strftime("%Y-%m-%d")
        by_day[date_str].append(log)

    # Constrói resposta para cada dia
    stats = []
    for date_str, day_logs in sorted(by_day.items()):
        total = len(day_logs)
        correct = sum(1 for l in day_logs if l.rating >= 3)
        stats.append(DailyStatsResponse(
            date=date_str,
            cards_reviewed=total,
            correct_rate=round(correct / total, 3) if total > 0 else 0.0,
            study_time_minutes=0,
            new_cards_learned=0,
        ))

    return stats


async def _calculate_streak(db: AsyncSession, user_id: str) -> int:
    """Calcula streak atual (dias consecutivos com pelo menos 1 revisão)."""
    result = await db.execute(
        select(ReviewLog.reviewed_at).where(
            ReviewLog.user_id == user_id
        ).order_by(ReviewLog.reviewed_at.desc())
    )
    logs = result.scalars().all()
    if not logs:
        return 0

    # Coleta os dias únicos com atividade
    days_with_activity = set()
    for log in logs:
        dt = log if isinstance(log, datetime) else log
        if dt.tzinfo is None:
            dt = dt.replace(tzinfo=timezone.utc)
        days_with_activity.add(dt.date())

    today = datetime.now(timezone.utc).date()
    streak = 0
    current_day = today

    while current_day in days_with_activity:
        streak += 1
        current_day = current_day - timedelta(days=1)

    return streak


async def _calculate_longest_streak(db: AsyncSession, user_id: str) -> int:
    """Calcula o maior streak já atingido."""
    result = await db.execute(
        select(ReviewLog.reviewed_at).where(
            ReviewLog.user_id == user_id
        ).order_by(ReviewLog.reviewed_at)
    )
    logs = result.scalars().all()
    if not logs:
        return 0

    days = sorted({
        (l if isinstance(l, datetime) else l).date()
        for l in logs
    })

    longest = 1
    current = 1
    for i in range(1, len(days)):
        if (days[i] - days[i - 1]).days == 1:
            current += 1
            longest = max(longest, current)
        else:
            current = 1

    return longest
