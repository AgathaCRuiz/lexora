import io
from fastapi import APIRouter, Depends, UploadFile, File, Form, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import get_current_user_id
from app.core.config import settings
from app.schemas.schemas import GenerateFromTextRequest, GenerateResponse, ApiResponse
from app.services import ai_service

router = APIRouter(prefix="/ai", tags=["ai"])


@router.post("/generate/text", response_model=ApiResponse[GenerateResponse])
async def generate_from_text(
    payload: GenerateFromTextRequest,
    user_id: str = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    """
    Gera flashcards a partir de um texto fornecido.

    - text: o conteúdo para gerar os cards (mínimo 50 chars)
    - card_count: quantos cards gerar (3-30)
    - deck_id: se fornecido, salva os cards direto no deck
    - language: idioma para geração ("pt" = frente em inglês, verso em PT)
    """
    result = await ai_service.generate_from_text(db, user_id, payload)
    return ApiResponse(
        data=result,
        message=f"{result.cards_created} cards gerados com sucesso!"
    )


@router.post("/generate/pdf", response_model=ApiResponse[GenerateResponse])
async def generate_from_pdf(
    file: UploadFile = File(...),
    deck_id: str | None = Form(default=None),
    card_count: int = Form(default=15, ge=1, le=30),
    user_id: str = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    """
    Faz upload de um PDF e gera flashcards a partir do conteúdo.

    O backend extrai o texto do PDF com PyMuPDF (sem OCR por enquanto),
    depois passa para o Groq (Llama 3.3 70B) que estrutura em flashcards.
    """
    # Validação do arquivo
    if not file.filename or not file.filename.lower().endswith(".pdf"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Apenas arquivos PDF são aceitos",
        )

    content = await file.read()
    size_mb = len(content) / (1024 * 1024)
    if size_mb > settings.MAX_UPLOAD_SIZE_MB:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail=f"Arquivo muito grande. Máximo: {settings.MAX_UPLOAD_SIZE_MB}MB",
        )

    # Extrai texto do PDF
    extracted_text = _extract_pdf_text(content)
    if len(extracted_text.strip()) < 100:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Não foi possível extrair texto do PDF. Verifique se o arquivo não é apenas imagens.",
        )

    result = await ai_service.generate_from_pdf_text(
        db, user_id, extracted_text, deck_id, card_count
    )
    return ApiResponse(
        data=result,
        message=f"{result.cards_created} cards gerados de '{file.filename}'!"
    )


def _extract_pdf_text(content: bytes) -> str:
    """
    Extrai texto de um PDF usando PyMuPDF.

    PyMuPDF (fitz) é mais robusto que PyPDF2 para PDFs complexos:
    - Suporta PDFs com fontes embedadas
    - Melhor extração de layout (colunas, tabelas)
    - Mais rápido e sem dependências externas

    Nota: não faz OCR — PDFs escaneados como imagem não funcionam.
    OCR com Tesseract ou Google Vision está planejado para v2.
    """
    try:
        import fitz  # PyMuPDF

        doc = fitz.open(stream=content, filetype="pdf")
        text_parts = []

        for page_num in range(min(doc.page_count, 20)):  # máx 20 páginas
            page = doc[page_num]
            text_parts.append(page.get_text())

        doc.close()
        return "\n".join(text_parts)

    except ImportError:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="PyMuPDF não instalado. Execute: pip install pymupdf",
        )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=f"Erro ao ler PDF: {str(e)}",
        )
