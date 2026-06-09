"""
Serviço de decks e flashcards.

Padrões usados:
- select() com where() em vez de query() — API moderna do SQLAlchemy 2.0
- flush() após inserções para obter ID sem commitar (o commit é do get_db)
- Atualização com setattr() para só tocar nos campos enviados (PATCH semântico)
"""

from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, and_
from fastapi import HTTPException, status
from datetime import datetime, timezone

from app.models.models import Deck, Flashcard, CardReview
from app.schemas.schemas import DeckCreate, DeckUpdate, FlashcardCreate, FlashcardUpdate, DeckResponse
from app.services.fsrs_service import get_due_cards


# ─── Decks ────────────────────────────────────────────────────────────────────

async def list_decks(db: AsyncSession, user_id: str) -> list[DeckResponse]:
    """Lista todos os decks do usuário com contagem de cards devidos."""
    result = await db.execute(
        select(Deck).where(Deck.user_id == user_id).order_by(Deck.updated_at.desc())
    )
    decks = result.scalars().all()

    # Para cada deck, calcular due_count (cards para revisar hoje)
    # Em produção com muitos decks, isso seria feito com uma subquery
    responses = []
    for deck in decks:
        due_count = await _count_due_cards(db, user_id, deck.id)
        deck_data = DeckResponse.model_validate(deck)
        deck_data.due_count = due_count
        responses.append(deck_data)

    return responses


async def get_deck(db: AsyncSession, user_id: str, deck_id: str) -> DeckResponse:
    """Busca um deck por ID, verificando que pertence ao usuário."""
    deck = await _get_deck_or_404(db, user_id, deck_id)
    due_count = await _count_due_cards(db, user_id, deck_id)
    deck_data = DeckResponse.model_validate(deck)
    deck_data.due_count = due_count
    return deck_data


async def create_deck(db: AsyncSession, user_id: str, payload: DeckCreate) -> DeckResponse:
    deck = Deck(user_id=user_id, **payload.model_dump())
    db.add(deck)
    await db.flush()
    return DeckResponse.model_validate(deck)


async def update_deck(db: AsyncSession, user_id: str, deck_id: str, payload: DeckUpdate) -> DeckResponse:
    deck = await _get_deck_or_404(db, user_id, deck_id)

    # Atualiza só os campos enviados (exclude_unset ignora campos não enviados no JSON)
    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(deck, field, value)

    deck.updated_at = datetime.now(timezone.utc)
    await db.flush()
    return DeckResponse.model_validate(deck)


async def delete_deck(db: AsyncSession, user_id: str, deck_id: str) -> None:
    deck = await _get_deck_or_404(db, user_id, deck_id)
    await db.delete(deck)  # cascade deleta os flashcards também (configurado no model)


# ─── Flashcards ──────────────────────────────────────────────────────────────

async def list_flashcards(db: AsyncSession, user_id: str, deck_id: str) -> list[Flashcard]:
    """Lista todos os flashcards de um deck."""
    await _get_deck_or_404(db, user_id, deck_id)  # verifica ownership
    result = await db.execute(
        select(Flashcard).where(Flashcard.deck_id == deck_id).order_by(Flashcard.created_at)
    )
    return list(result.scalars().all())


async def get_due_flashcards(db: AsyncSession, user_id: str, deck_id: str) -> list[Flashcard]:
    """Retorna os cards devidos para revisão hoje (filtro FSRS)."""
    await _get_deck_or_404(db, user_id, deck_id)

    # Busca todos os cards do deck
    cards_result = await db.execute(
        select(Flashcard).where(Flashcard.deck_id == deck_id)
    )
    all_cards = list(cards_result.scalars().all())

    # Busca os estados FSRS do usuário para esses cards
    card_ids = [c.id for c in all_cards]
    if not card_ids:
        return []

    reviews_result = await db.execute(
        select(CardReview).where(
            and_(CardReview.user_id == user_id, CardReview.flashcard_id.in_(card_ids))
        )
    )
    reviews = list(reviews_result.scalars().all())

    return get_due_cards(reviews, all_cards)


async def create_flashcard(db: AsyncSession, user_id: str, deck_id: str, payload: FlashcardCreate) -> Flashcard:
    await _get_deck_or_404(db, user_id, deck_id)

    card = Flashcard(deck_id=deck_id, **payload.model_dump())
    db.add(card)

    # Atualiza o contador denormalizado no deck
    await _increment_card_count(db, deck_id, 1)
    await db.flush()
    return card


async def create_flashcards_bulk(
    db: AsyncSession, deck_id: str, cards_data: list[dict], ai_generated: bool = False
) -> list[Flashcard]:
    """Cria múltiplos flashcards de uma vez (usado pela IA)."""
    cards = [
        Flashcard(deck_id=deck_id, ai_generated=ai_generated, **data)
        for data in cards_data
    ]
    db.add_all(cards)
    await _increment_card_count(db, deck_id, len(cards))
    await db.flush()
    return cards


async def update_flashcard(
    db: AsyncSession, user_id: str, deck_id: str, card_id: str, payload: FlashcardUpdate
) -> Flashcard:
    card = await _get_card_or_404(db, user_id, deck_id, card_id)
    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(card, field, value)
    card.updated_at = datetime.now(timezone.utc)
    await db.flush()
    return card


async def delete_flashcard(db: AsyncSession, user_id: str, deck_id: str, card_id: str) -> None:
    card = await _get_card_or_404(db, user_id, deck_id, card_id)
    await db.delete(card)
    await _increment_card_count(db, deck_id, -1)


# ─── Helpers privados ─────────────────────────────────────────────────────────

async def _get_deck_or_404(db: AsyncSession, user_id: str, deck_id: str) -> Deck:
    result = await db.execute(
        select(Deck).where(and_(Deck.id == deck_id, Deck.user_id == user_id))
    )
    deck = result.scalar_one_or_none()
    if not deck:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Deck não encontrado")
    return deck


async def _get_card_or_404(
    db: AsyncSession, user_id: str, deck_id: str, card_id: str
) -> Flashcard:
    # Verifica ownership via deck
    await _get_deck_or_404(db, user_id, deck_id)
    result = await db.execute(
        select(Flashcard).where(and_(Flashcard.id == card_id, Flashcard.deck_id == deck_id))
    )
    card = result.scalar_one_or_none()
    if not card:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Card não encontrado")
    return card


async def _count_due_cards(db: AsyncSession, user_id: str, deck_id: str) -> int:
    """Conta quantos cards do deck estão devidos agora."""
    now = datetime.now(timezone.utc)

    # Cards com review marcado como due <= agora
    reviewed = await db.execute(
        select(func.count()).select_from(CardReview).join(
            Flashcard, CardReview.flashcard_id == Flashcard.id
        ).where(
            and_(
                Flashcard.deck_id == deck_id,
                CardReview.user_id == user_id,
                CardReview.due <= now,
            )
        )
    )
    reviewed_count = reviewed.scalar() or 0

    # Cards que nunca foram revisados (novos)
    reviewed_ids_result = await db.execute(
        select(CardReview.flashcard_id).join(
            Flashcard, CardReview.flashcard_id == Flashcard.id
        ).where(
            and_(Flashcard.deck_id == deck_id, CardReview.user_id == user_id)
        )
    )
    reviewed_ids = {row[0] for row in reviewed_ids_result}

    new_count_result = await db.execute(
        select(func.count()).select_from(Flashcard).where(
            and_(
                Flashcard.deck_id == deck_id,
                ~Flashcard.id.in_(reviewed_ids) if reviewed_ids else True,
            )
        )
    )
    new_count = new_count_result.scalar() or 0

    return reviewed_count + new_count


async def _increment_card_count(db: AsyncSession, deck_id: str, delta: int) -> None:
    result = await db.execute(select(Deck).where(Deck.id == deck_id))
    deck = result.scalar_one_or_none()
    if deck:
        deck.card_count = max(0, deck.card_count + delta)
