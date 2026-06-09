from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import get_current_user_id
from app.schemas.schemas import (
    DeckCreate, DeckUpdate, DeckResponse,
    FlashcardCreate, FlashcardUpdate, FlashcardResponse,
    ApiResponse
)
from app.services import deck_service

# ─── Decks ────────────────────────────────────────────────────────────────────
router = APIRouter(prefix="/decks", tags=["decks"])


@router.get("", response_model=ApiResponse[list[DeckResponse]])
async def list_decks(
    user_id: str = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    """Lista todos os decks do usuário autenticado, com due_count calculado."""
    decks = await deck_service.list_decks(db, user_id)
    return ApiResponse(data=decks)


@router.post("", response_model=ApiResponse[DeckResponse], status_code=201)
async def create_deck(
    payload: DeckCreate,
    user_id: str = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    deck = await deck_service.create_deck(db, user_id, payload)
    return ApiResponse(data=deck, message="Deck criado!")


@router.get("/{deck_id}", response_model=ApiResponse[DeckResponse])
async def get_deck(
    deck_id: str,
    user_id: str = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    deck = await deck_service.get_deck(db, user_id, deck_id)
    return ApiResponse(data=deck)


@router.patch("/{deck_id}", response_model=ApiResponse[DeckResponse])
async def update_deck(
    deck_id: str,
    payload: DeckUpdate,
    user_id: str = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    deck = await deck_service.update_deck(db, user_id, deck_id, payload)
    return ApiResponse(data=deck)


@router.delete("/{deck_id}", status_code=204)
async def delete_deck(
    deck_id: str,
    user_id: str = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    await deck_service.delete_deck(db, user_id, deck_id)


# ─── Flashcards (nested under decks) ─────────────────────────────────────────

@router.get("/{deck_id}/cards", response_model=ApiResponse[list[FlashcardResponse]])
async def list_cards(
    deck_id: str,
    user_id: str = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    """Lista todos os cards de um deck."""
    cards = await deck_service.list_flashcards(db, user_id, deck_id)
    return ApiResponse(data=[FlashcardResponse.model_validate(c) for c in cards])


@router.get("/{deck_id}/due", response_model=ApiResponse[list[FlashcardResponse]])
async def get_due_cards(
    deck_id: str,
    user_id: str = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    """
    Retorna os cards agendados para revisão hoje (FSRS).
    É esse endpoint que o frontend chama ao iniciar uma sessão de estudo.
    """
    cards = await deck_service.get_due_flashcards(db, user_id, deck_id)
    return ApiResponse(data=[FlashcardResponse.model_validate(c) for c in cards])


@router.post("/{deck_id}/cards", response_model=ApiResponse[FlashcardResponse], status_code=201)
async def create_card(
    deck_id: str,
    payload: FlashcardCreate,
    user_id: str = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    card = await deck_service.create_flashcard(db, user_id, deck_id, payload)
    return ApiResponse(data=FlashcardResponse.model_validate(card), message="Card criado!")


@router.patch("/{deck_id}/cards/{card_id}", response_model=ApiResponse[FlashcardResponse])
async def update_card(
    deck_id: str,
    card_id: str,
    payload: FlashcardUpdate,
    user_id: str = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    card = await deck_service.update_flashcard(db, user_id, deck_id, card_id, payload)
    return ApiResponse(data=FlashcardResponse.model_validate(card))


@router.delete("/{deck_id}/cards/{card_id}", status_code=204)
async def delete_card(
    deck_id: str,
    card_id: str,
    user_id: str = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    await deck_service.delete_flashcard(db, user_id, deck_id, card_id)
