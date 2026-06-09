"""
Serviço FSRS — encapsula o algoritmo de repetição espaçada.

Por que um serviço separado e não chamar o fsrs diretamente no router?
- Isolamento: se trocarmos a lib ou a versão do algoritmo,
  mudamos aqui e nada mais no sistema precisa saber.
- Testabilidade: podemos testar o serviço sem banco de dados.
- Clareza: a lógica de negócio fica aqui, não misturada com HTTP.

Como o FSRS funciona (resumo):
  1. Cada card tem um estado: Learning → Review → Relearning
  2. O usuário avalia com 1-4 (Again/Hard/Good/Easy)
  3. O algoritmo calcula stability (quanto a memória dura) e difficulty
  4. A próxima revisão é agendada com base nesses valores
  5. Quanto maior o acerto, maior o intervalo até a próxima revisão
"""

from datetime import datetime, timezone
from fsrs import Card as FSRSCard, Rating, Scheduler, State
from app.core.config import settings
from app.models.models import CardReview, Flashcard


# Rating mapping: nossos ints (1-4) para os enums do fsrs
RATING_MAP = {
    1: Rating.Again,
    2: Rating.Hard,
    3: Rating.Good,
    4: Rating.Easy,
}

# Scheduler singleton — parâmetros padrão do FSRS 5
# desired_retention=0.9 significa: queremos que o usuário lembre 90%
# dos cards no momento da revisão agendada
_scheduler = Scheduler(desired_retention=settings.FSRS_DESIRED_RETENTION)


def _orm_to_fsrs_card(review: CardReview | None, card_id: int) -> FSRSCard:
    """
    Converte nosso model ORM para o objeto Card do fsrs.

    Se o card nunca foi revisado (review=None), retorna um Card novo.
    O fsrs usa um int como card_id — usamos o hash do UUID.
    """
    if review is None:
        return FSRSCard(card_id=card_id)

    # Reconstrói o Card a partir do estado salvo no banco
    fsrs_card = FSRSCard(card_id=card_id)

    # Mapeamos os estados salvos de volta para os enums do fsrs
    state_map = {
        "learning":   State.Learning,
        "review":     State.Review,
        "relearning": State.Relearning,
    }
    fsrs_card.state = state_map.get(review.state, State.Learning)
    fsrs_card.step = review.step
    fsrs_card.stability = review.stability
    fsrs_card.difficulty = review.difficulty
    fsrs_card.due = review.due
    fsrs_card.last_review = review.last_review

    return fsrs_card


def process_review(
    flashcard: Flashcard,
    current_review: CardReview | None,
    rating: int,
) -> dict:
    """
    Processa uma revisão e retorna os novos valores FSRS.

    Args:
        flashcard: o card que foi revisado
        current_review: estado atual do FSRS (None se primeira revisão)
        rating: avaliação do usuário (1-4)

    Returns:
        dict com os novos valores para salvar em CardReview
    """
    # Converte para o formato esperado pelo fsrs
    card_int_id = abs(hash(flashcard.id)) % (10**9)
    fsrs_card = _orm_to_fsrs_card(current_review, card_int_id)
    fsrs_rating = RATING_MAP[rating]

    # Aplica o algoritmo — review_card retorna (Card atualizado, ReviewLog)
    updated_card, review_log = _scheduler.review_card(fsrs_card, fsrs_rating)

    # Mapeamos o estado de volta para string
    state_reverse_map = {
        State.Learning:   "learning",
        State.Review:     "review",
        State.Relearning: "relearning",
    }

    # Calcula scheduled_days (diferença entre due novo e agora)
    now = datetime.now(timezone.utc)
    due = updated_card.due
    if due.tzinfo is None:
        due = due.replace(tzinfo=timezone.utc)
    scheduled_days = max(0, (due - now).days)

    return {
        "stability":     updated_card.stability,
        "difficulty":    updated_card.difficulty,
        "state":         state_reverse_map.get(updated_card.state, "learning"),
        "step":          updated_card.step or 0,
        "due":           due,
        "last_review":   now,
        "scheduled_days": scheduled_days,
        # lapses: incrementa se rating == Again
        "lapses_delta":  1 if rating == 1 else 0,
    }


def get_due_cards(reviews: list[CardReview], flashcards: list[Flashcard]) -> list[Flashcard]:
    """
    Filtra os cards que estão devidos para revisão agora.

    Recebe todos os cards do deck e seus estados FSRS,
    retorna apenas os que têm due <= agora (ou que nunca foram revisados).
    """
    now = datetime.now(timezone.utc)
    review_map = {r.flashcard_id: r for r in reviews}

    due_cards = []
    for card in flashcards:
        review = review_map.get(card.id)
        if review is None:
            # Card novo — nunca revisado, sempre inclui
            due_cards.append(card)
        else:
            due = review.due
            if due.tzinfo is None:
                due = due.replace(tzinfo=timezone.utc)
            if due <= now:
                due_cards.append(card)

    return due_cards
