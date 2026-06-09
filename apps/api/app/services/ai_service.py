"""
Serviço de IA — geração de flashcards com Groq (Llama 3.3 70B).

Arquitetura provider-agnostic:
  A função _call_llm() é o único ponto que conhece o Groq.
  Para trocar para OpenAI ou qualquer outro modelo:
  só muda essa função. O resto do sistema não sabe qual modelo está sendo usado.

Por que Groq + Llama 3.3 70B?
  - Gratuito com limites generosos (até ~14k requisições/dia no tier free)
  - Extremamente rápido (latência ~500ms para geração de cards — LPU™ inference)
  - Excelente para português e inglês
  - API compatível com OpenAI (fácil de migrar)

Estratégia de prompt engineering:
  - Pedimos JSON estruturado diretamente
  - Few-shot examples no prompt para consistência
  - Validação do JSON retornado antes de salvar
"""

import json
import logging
import httpx
from fastapi import HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.schemas.schemas import GenerateFromTextRequest, GenerateResponse, GeneratedCardItem
from app.services.deck_service import create_flashcards_bulk, _get_deck_or_404

logger = logging.getLogger("lexora.ai")


# ─── Prompt Engineering ───────────────────────────────────────────────────────

SYSTEM_PROMPT = """Você é um especialista em criação de flashcards para memorização eficiente.
Seu objetivo é criar flashcards claros, objetivos e úteis para estudo com repetição espaçada.

Regras para bons flashcards:
- Frente: uma pergunta ou conceito específico (não genérico)
- Verso: resposta direta e concisa
- Dica: exemplo de uso ou contexto (especialmente para vocabulário)
- Cada card deve testar UMA coisa apenas (princípio minimum information)
- Para idiomas: inclua pronúncia ou exemplo de frase na dica

Responda SEMPRE com JSON válido, sem markdown, sem explicações extras."""


def _build_prompt(text: str, card_count: int, language: str) -> str:
    lang_instruction = (
        "Os cards devem ter frente em inglês e verso em português."
        if language == "pt" else
        f"Os cards devem estar no idioma: {language}."
    )

    return f"""Analise o texto abaixo e crie exatamente {card_count} flashcards.
{lang_instruction}

Texto fonte:
---
{text}
---

Retorne um JSON com este formato exato:
{{
  "cards": [
    {{
      "front": "pergunta ou conceito",
      "back": "resposta ou tradução",
      "hint": "exemplo de uso ou dica contextual",
      "tags": ["tag1", "tag2"]
    }}
  ]
}}

Crie {card_count} cards agora:"""


# ─── LLM Call ────────────────────────────────────────────────────────────────

async def _call_groq(prompt: str) -> str:
    """
    Chama a API do Groq (Llama 3.3 70B).
    Retorna o texto gerado ou levanta exceção em caso de erro.

    A API do Groq é compatível com o formato OpenAI Chat Completions.
    """
    if not settings.GROQ_API_KEY:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Chave da API Groq não configurada. Adicione GROQ_API_KEY no .env",
        )

    url = "https://api.groq.com/openai/v1/chat/completions"

    payload = {
        "model": settings.GROQ_MODEL,
        "messages": [
            {"role": "system", "content": SYSTEM_PROMPT},
            {"role": "user", "content": prompt},
        ],
        "temperature": 0.4,
        "max_tokens": 4096,
        "response_format": {"type": "json_object"},
    }

    headers = {
        "Authorization": f"Bearer {settings.GROQ_API_KEY}",
        "Content-Type": "application/json",
    }

    logger.info("Chamando Groq API: model=%s", settings.GROQ_MODEL)

    async with httpx.AsyncClient(timeout=60.0) as client:
        try:
            response = await client.post(url, json=payload, headers=headers)
            response.raise_for_status()
        except httpx.TimeoutException as e:
            logger.error("Groq API timeout")
            raise HTTPException(
                status_code=status.HTTP_504_GATEWAY_TIMEOUT,
                detail="Groq API timeout — tente novamente",
            ) from e
        except httpx.HTTPStatusError as e:
            # Loga o corpo completo do erro para debug
            error_body = e.response.text if e.response else "sem corpo"
            logger.error("Groq API erro HTTP %s: %s", e.response.status_code, error_body)
            try:
                error_data = e.response.json()
                groq_error = error_data.get("error", {}).get("message", str(error_data))
            except Exception:
                groq_error = error_body
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail=f"Erro na API Groq ({e.response.status_code}): {groq_error}",
            ) from e
        except Exception as e:
            logger.exception("Erro inesperado ao chamar Groq")
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail=f"Erro inesperado ao chamar Groq: {str(e)}",
            ) from e

    data = response.json()
    logger.info("Groq API respondeu com sucesso")

    try:
        content = data["choices"][0]["message"]["content"]
        return content
    except (KeyError, IndexError) as e:
        logger.error("Resposta Groq inesperada: %s", json.dumps(data, indent=2)[:1000])
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Resposta inesperada da API Groq — estrutura diferente do esperado",
        ) from e


def _parse_cards(raw_json: str) -> list[GeneratedCardItem]:
    """
    Faz parse do JSON retornado pelo Groq.
    Valida estrutura e retorna lista de GeneratedCardItem.
    Tolerante a pequenos erros de formatação.
    """
    try:
        # Remove possíveis backticks residuais
        clean = raw_json.strip().strip("```json").strip("```").strip()
        data = json.loads(clean)

        cards_raw = data.get("cards", data if isinstance(data, list) else [])

        cards = []
        for item in cards_raw:
            if not isinstance(item, dict):
                continue
            front = str(item.get("front", "")).strip()
            back  = str(item.get("back", "")).strip()
            if not front or not back:
                continue
            cards.append(GeneratedCardItem(
                front=front,
                back=back,
                hint=str(item.get("hint", "")).strip() or None,
                tags=item.get("tags", []) if isinstance(item.get("tags"), list) else [],
            ))

        return cards

    except (json.JSONDecodeError, ValueError) as e:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=f"IA retornou formato inválido: {e}",
        ) from e


# ─── Ponto de entrada público ─────────────────────────────────────────────────

async def generate_from_text(
    db: AsyncSession,
    user_id: str,
    payload: GenerateFromTextRequest,
) -> GenerateResponse:
    """
    Gera flashcards a partir de um texto.
    Se deck_id for fornecido, salva os cards no deck automaticamente.
    """
    prompt = _build_prompt(payload.text, payload.card_count, payload.language)
    raw = await _call_groq(prompt)
    cards = _parse_cards(raw)

    if not cards:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="IA não conseguiu gerar cards a partir deste texto. Tente com um texto mais descritivo.",
        )

    # Salva no deck se deck_id fornecido
    deck_id = None
    if payload.deck_id:
        await _get_deck_or_404(db, user_id, payload.deck_id)  # verifica ownership
        cards_data = [c.model_dump() for c in cards]
        await create_flashcards_bulk(db, payload.deck_id, cards_data, ai_generated=True)
        deck_id = payload.deck_id

    return GenerateResponse(
        cards=cards,
        deck_id=deck_id,
        cards_created=len(cards),
    )


async def generate_from_pdf_text(
    db: AsyncSession,
    user_id: str,
    extracted_text: str,
    deck_id: str | None,
    card_count: int = 15,
) -> GenerateResponse:
    """
    Gera flashcards a partir de texto extraído de um PDF.
    O texto já vem processado pelo endpoint de upload.
    """
    # Limita o texto para não exceder o contexto do modelo
    text_truncated = extracted_text[:8000]

    return await generate_from_text(db, user_id, GenerateFromTextRequest(
        text=text_truncated,
        deck_id=deck_id,
        card_count=card_count,
        language="pt",
    ))
