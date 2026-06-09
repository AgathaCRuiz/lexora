"""
Schemas Pydantic v2 — validação de entrada e serialização de saída.

Por que schemas separados dos models?
- Models = estrutura do banco (SQLAlchemy)
- Schemas = contrato da API (o que entra e sai)
- Nunca expor campos internos (hashed_password, por ex.) acidentalmente
- Permite que a API evolua independente do banco

Convenção de nomenclatura:
  XxxCreate  — payload para POST (criação)
  XxxUpdate  — payload para PATCH (atualização parcial)
  XxxResponse — o que a API devolve
"""

from datetime import datetime
from pydantic import BaseModel, EmailStr, Field, field_validator
from typing import Any


# ─── Helpers ─────────────────────────────────────────────────────────────────

class ApiResponse[T](BaseModel):
    """Envelope padrão de resposta. Toda rota devolve esse formato."""
    data: T
    message: str | None = None


# ─── Auth ────────────────────────────────────────────────────────────────────

class RegisterRequest(BaseModel):
    name: str = Field(min_length=2, max_length=100)
    email: EmailStr
    password: str = Field(min_length=8, max_length=100)

    @field_validator("password")
    @classmethod
    def password_strength(cls, v: str) -> str:
        """Garante que a senha tem pelo menos um número e uma letra."""
        if not any(c.isdigit() for c in v):
            raise ValueError("Senha deve conter pelo menos um número")
        if not any(c.isalpha() for c in v):
            raise ValueError("Senha deve conter pelo menos uma letra")
        return v


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class TokenResponse(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"


class RefreshRequest(BaseModel):
    refresh_token: str


class UserResponse(BaseModel):
    id: str
    email: str
    name: str
    avatar_url: str | None = None
    plan: str
    settings: dict[str, Any] = {}
    created_at: datetime

    model_config = {"from_attributes": True}  # permite criar de ORM objects


# ─── Deck ────────────────────────────────────────────────────────────────────

class DeckCreate(BaseModel):
    title: str = Field(min_length=1, max_length=255)
    description: str | None = Field(default=None, max_length=1000)
    language: str | None = Field(default=None, max_length=10)
    tags: list[str] = []
    cover_color: str = "purple"

    @field_validator("cover_color")
    @classmethod
    def valid_color(cls, v: str) -> str:
        allowed = {"purple", "peach", "mint", "sky", "amber"}
        if v not in allowed:
            raise ValueError(f"Cor deve ser uma de: {allowed}")
        return v


class DeckUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=255)
    description: str | None = None
    language: str | None = None
    tags: list[str] | None = None
    cover_color: str | None = None
    is_public: bool | None = None


class DeckResponse(BaseModel):
    id: str
    user_id: str
    title: str
    description: str | None = None
    language: str | None = None
    tags: list[str] = []
    is_public: bool
    cover_color: str
    card_count: int
    due_count: int = 0          # calculado pelo serviço, não no banco
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


# ─── Flashcard ───────────────────────────────────────────────────────────────

class FlashcardCreate(BaseModel):
    front: str = Field(min_length=1, max_length=2000)
    back: str = Field(min_length=1, max_length=2000)
    hint: str | None = Field(default=None, max_length=500)
    tags: list[str] = []


class FlashcardUpdate(BaseModel):
    front: str | None = Field(default=None, min_length=1, max_length=2000)
    back: str | None = Field(default=None, min_length=1, max_length=2000)
    hint: str | None = None
    tags: list[str] | None = None


class CardReviewState(BaseModel):
    """Estado FSRS atual de um card — incluído no FlashcardResponse."""
    stability: float | None = None
    difficulty: float | None = None
    state: str = "learning"
    reps: int = 0
    lapses: int = 0
    due: datetime
    last_review: datetime | None = None

    model_config = {"from_attributes": True}


class FlashcardResponse(BaseModel):
    id: str
    deck_id: str
    front: str
    back: str
    hint: str | None = None
    tags: list[str] = []
    ai_generated: bool = False
    review: CardReviewState | None = None
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


# ─── Study / FSRS ────────────────────────────────────────────────────────────

class ReviewRequest(BaseModel):
    flashcard_id: str
    rating: int = Field(ge=1, le=4, description="1=Again, 2=Hard, 3=Good, 4=Easy")
    response_time_ms: int | None = Field(default=None, ge=0)


class ReviewResponse(BaseModel):
    flashcard_id: str
    next_due: datetime
    scheduled_days: int
    state: str
    stability: float | None = None


class SessionSubmit(BaseModel):
    deck_id: str
    results: list[ReviewRequest]
    duration_ms: int = Field(ge=0)


# ─── Analytics ───────────────────────────────────────────────────────────────

class DailyStatsResponse(BaseModel):
    date: str                   # "2024-01-15"
    cards_reviewed: int
    correct_rate: float         # 0.0 – 1.0
    study_time_minutes: int
    new_cards_learned: int


class OverallStatsResponse(BaseModel):
    total_cards: int
    total_decks: int
    total_reviews: int
    current_streak: int
    longest_streak: int
    average_correct_rate: float
    total_study_time_minutes: int
    cards_created_by_ai: int


# ─── AI ──────────────────────────────────────────────────────────────────────

class GenerateFromTextRequest(BaseModel):
    text: str = Field(min_length=50, max_length=10_000)
    deck_id: str | None = None
    card_count: int = Field(default=10, ge=1, le=30)
    language: str = "pt"        # idioma dos cards gerados


class GeneratedCardItem(BaseModel):
    front: str
    back: str
    hint: str | None = None
    tags: list[str] = []


class GenerateResponse(BaseModel):
    cards: list[GeneratedCardItem]
    deck_id: str | None = None
    cards_created: int
