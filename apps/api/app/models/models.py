"""
Models SQLAlchemy — representam as tabelas do banco de dados.

Padrão usado:
- UUIDs como PKs (melhor para distribuição e segurança que auto-increment)
- Timestamps com timezone UTC em todos os registros
- Relacionamentos declarados com lazy="selectin" (evita N+1 queries em async)
"""

import uuid
from datetime import datetime, timezone
from sqlalchemy import (
    String, Text, Boolean, Integer, Float,
    DateTime, ForeignKey, JSON, Enum as SAEnum
)
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.core.database import Base


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


def new_uuid() -> str:
    return str(uuid.uuid4())


# ─── User ────────────────────────────────────────────────────────────────────

class User(Base):
    __tablename__ = "users"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    email: Mapped[str] = mapped_column(String(255), unique=True, nullable=False, index=True)
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    hashed_password: Mapped[str] = mapped_column(String(255), nullable=False)
    avatar_url: Mapped[str | None] = mapped_column(String(500), nullable=True)
    plan: Mapped[str] = mapped_column(String(20), default="free")  # free | pro
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)
    settings: Mapped[dict] = mapped_column(JSON, default=dict)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, onupdate=utcnow)

    # Relacionamentos
    decks: Mapped[list["Deck"]] = relationship(back_populates="user", cascade="all, delete-orphan", lazy="selectin")
    card_reviews: Mapped[list["CardReview"]] = relationship(back_populates="user", cascade="all, delete-orphan")

    def __repr__(self) -> str:
        return f"<User {self.email}>"


# ─── Deck ────────────────────────────────────────────────────────────────────

class Deck(Base):
    __tablename__ = "decks"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    user_id: Mapped[str] = mapped_column(String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    title: Mapped[str] = mapped_column(String(255), nullable=False)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    language: Mapped[str | None] = mapped_column(String(10), nullable=True)  # "en", "pt"
    tags: Mapped[list] = mapped_column(JSON, default=list)
    is_public: Mapped[bool] = mapped_column(Boolean, default=False)
    cover_color: Mapped[str] = mapped_column(String(20), default="purple")  # purple|peach|mint|sky|amber
    card_count: Mapped[int] = mapped_column(Integer, default=0)  # denormalizado para performance
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, onupdate=utcnow)

    # Relacionamentos
    user: Mapped["User"] = relationship(back_populates="decks")
    flashcards: Mapped[list["Flashcard"]] = relationship(back_populates="deck", cascade="all, delete-orphan", lazy="selectin")

    def __repr__(self) -> str:
        return f"<Deck {self.title}>"


# ─── Flashcard ───────────────────────────────────────────────────────────────

class Flashcard(Base):
    __tablename__ = "flashcards"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    deck_id: Mapped[str] = mapped_column(String(36), ForeignKey("decks.id", ondelete="CASCADE"), nullable=False, index=True)
    front: Mapped[str] = mapped_column(Text, nullable=False)
    back: Mapped[str] = mapped_column(Text, nullable=False)
    hint: Mapped[str | None] = mapped_column(Text, nullable=True)
    tags: Mapped[list] = mapped_column(JSON, default=list)
    media_urls: Mapped[dict] = mapped_column(JSON, default=dict)
    ai_generated: Mapped[bool] = mapped_column(Boolean, default=False)
    source_chunk_id: Mapped[str | None] = mapped_column(String(36), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, onupdate=utcnow)

    # Relacionamentos
    deck: Mapped["Deck"] = relationship(back_populates="flashcards")
    review: Mapped["CardReview | None"] = relationship(back_populates="flashcard", uselist=False, lazy="selectin")
    review_logs: Mapped[list["ReviewLog"]] = relationship(back_populates="flashcard", cascade="all, delete-orphan")

    def __repr__(self) -> str:
        return f"<Flashcard {self.front[:30]}>"


# ─── CardReview (estado FSRS por card por usuário) ────────────────────────────

class CardReview(Base):
    """
    Estado atual do algoritmo FSRS para um card específico de um usuário.
    Um registro por (user_id, flashcard_id).

    Campos do FSRS:
    - stability: quanto tempo a memória é estável (em dias)
    - difficulty: 1-10, dificuldade intrínseca do card
    - state: Learning → Review → Relearning
    - due: próxima data de revisão agendada
    """
    __tablename__ = "card_reviews"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    user_id: Mapped[str] = mapped_column(String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    flashcard_id: Mapped[str] = mapped_column(String(36), ForeignKey("flashcards.id", ondelete="CASCADE"), nullable=False, index=True)

    # Campos internos do FSRS
    stability: Mapped[float | None] = mapped_column(Float, nullable=True)
    difficulty: Mapped[float | None] = mapped_column(Float, nullable=True)
    state: Mapped[str] = mapped_column(String(20), default="learning")  # learning|review|relearning
    step: Mapped[int] = mapped_column(Integer, default=0)
    reps: Mapped[int] = mapped_column(Integer, default=0)
    lapses: Mapped[int] = mapped_column(Integer, default=0)
    due: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
    last_review: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)

    # Relacionamentos
    user: Mapped["User"] = relationship(back_populates="card_reviews")
    flashcard: Mapped["Flashcard"] = relationship(back_populates="review")


# ─── ReviewLog (histórico de cada revisão — para analytics) ──────────────────

class ReviewLog(Base):
    """
    Log imutável de cada revisão feita pelo usuário.
    Nunca deletar — é a base para todos os analytics.
    """
    __tablename__ = "review_logs"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    user_id: Mapped[str] = mapped_column(String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    flashcard_id: Mapped[str] = mapped_column(String(36), ForeignKey("flashcards.id", ondelete="CASCADE"), nullable=False)
    deck_id: Mapped[str] = mapped_column(String(36), nullable=False, index=True)  # denorm para queries de analytics
    rating: Mapped[int] = mapped_column(Integer, nullable=False)  # 1=Again, 2=Hard, 3=Good, 4=Easy
    response_time_ms: Mapped[int | None] = mapped_column(Integer, nullable=True)
    reviewed_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, index=True)

    # Relacionamentos
    flashcard: Mapped["Flashcard"] = relationship(back_populates="review_logs")
