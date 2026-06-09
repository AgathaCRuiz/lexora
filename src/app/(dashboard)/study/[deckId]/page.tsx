"use client"

import { useState, useCallback, useEffect } from "react"
import { useParams } from "next/navigation"
import Link from "next/link"
import { ArrowLeft, Flag, Edit2, SkipForward } from "lucide-react"
import { FlashCard } from "@/components/flashcard/FlashCard"
import { RatingButtons } from "@/components/study/RatingButtons"
import { cn, sessionProgress } from "@/lib/utils"
import { useDueCards } from "@/lib/hooks/useDecks"
import { useDeck } from "@/lib/hooks/useDecks"
import apiClient from "@/lib/api/client"
import type { FlashcardResponse } from "@/lib/api/decks"
import type { ReviewRating } from "@/types"

export default function StudyPage() {
  const params = useParams()
  const deckId = params.deckId as string

  const { data: deck } = useDeck(deckId)
  const { data: dueCards = [], isLoading } = useDueCards(deckId)

  const [currentIndex, setCurrentIndex] = useState(0)
  const [isFlipped, setIsFlipped] = useState(false)
  const [correct, setCorrect] = useState(0)
  const [wrong, setWrong] = useState(0)
  const [isFinished, setIsFinished] = useState(false)
  const [startTime] = useState(Date.now())
  const [submitting, setSubmitting] = useState(false)

  const currentCard: FlashcardResponse | undefined = dueCards[currentIndex]
  const total = dueCards.length
  const progressPct = sessionProgress(currentIndex, total)

  const handleRate = useCallback(async (rating: ReviewRating) => {
    if (!isFlipped || !currentCard || submitting) return

    setSubmitting(true)
    if (rating >= 3) setCorrect((c) => c + 1)
    else setWrong((w) => w + 1)

    try {
      // Envia para o backend — FSRS calcula o próximo intervalo
      await apiClient.post("/study/review", {
        flashcard_id: currentCard.id,
        rating,
        response_time_ms: Date.now() - startTime,
      })
    } catch (err) {
      console.error("Erro ao salvar revisão:", err)
      // Continua mesmo com erro — não bloqueia o estudo
    }

    setTimeout(() => {
      const next = currentIndex + 1
      if (next >= total) {
        setIsFinished(true)
      } else {
        setCurrentIndex(next)
        setIsFlipped(false)
      }
      setSubmitting(false)
    }, 350)
  }, [isFlipped, currentCard, submitting, currentIndex, total, startTime])

  // Atalhos de teclado
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.code === "Space" && !isFlipped) { e.preventDefault(); setIsFlipped(true) }
      if (isFlipped && !submitting) {
        if (e.key === "1") handleRate(1)
        if (e.key === "2") handleRate(2)
        if (e.key === "3") handleRate(3)
        if (e.key === "4") handleRate(4)
      }
    }
    window.addEventListener("keydown", handler)
    return () => window.removeEventListener("keydown", handler)
  }, [isFlipped, submitting, handleRate])

  if (isLoading) {
    return (
      <div className="max-w-xl mx-auto flex flex-col items-center gap-4 pt-12">
        <div className="w-full h-48 bg-[#F5F5F5] rounded-2xl animate-pulse" />
        <p className="text-sm text-[#AAAAAA]">Carregando cards...</p>
      </div>
    )
  }

  if (total === 0) {
    return (
      <div className="max-w-xl mx-auto flex flex-col items-center gap-4 pt-12 text-center">
        <div className="text-5xl">🎉</div>
        <h2 className="text-xl font-medium text-[#1A1A1A]">Tudo em dia!</h2>
        <p className="text-sm text-[#AAAAAA]">Nenhum card para revisar agora neste deck.</p>
        <Link href="/decks" className="px-4 py-2 rounded-xl bg-[#C8C0F5] text-sm font-medium text-[#2D2480] hover:bg-[#B5AAF0] transition-all">
          Ver meus decks
        </Link>
      </div>
    )
  }

  if (isFinished) {
    const pct = Math.round((correct / total) * 100)
    const durationMin = Math.max(1, Math.round((Date.now() - startTime) / 60000))
    return (
      <div className="max-w-md mx-auto flex flex-col items-center gap-5 pt-8 text-center">
        <div className="text-5xl">{pct >= 70 ? "🎉" : "💪"}</div>
        <h2 className="text-xl font-medium text-[#1A1A1A]">Sessão concluída!</h2>
        <p className="text-sm text-[#AAAAAA]">Você revisou {total} cards em {durationMin} min</p>
        <div className="grid grid-cols-3 gap-3 w-full mt-2">
          <div className="bg-[#D9F3E8] rounded-2xl p-4">
            <p className="text-2xl font-medium text-[#0F4A30]">{correct}</p>
            <p className="text-xs text-[#1D7A50] mt-1">acertos</p>
          </div>
          <div className="bg-[#FDE8DC] rounded-2xl p-4">
            <p className="text-2xl font-medium text-[#7A2E0E]">{wrong}</p>
            <p className="text-xs text-[#C45A20] mt-1">erros</p>
          </div>
          <div className="bg-[#EDE9FF] rounded-2xl p-4">
            <p className="text-2xl font-medium text-[#2D2480]">{pct}%</p>
            <p className="text-xs text-[#5A4FCF] mt-1">acerto</p>
          </div>
        </div>
        <p className="text-xs text-[#7B6FD4] bg-[#F5F3FF] rounded-xl px-4 py-2.5 w-full">
          FSRS agendou sua próxima revisão com base no desempenho
        </p>
        <div className="flex gap-3">
          <Link href="/dashboard" className="px-4 py-2 rounded-xl border border-[#E8E8E8] text-sm text-[#3A3A3A] hover:bg-[#F5F3FF] transition-all">
            Dashboard
          </Link>
          <Link href="/analytics" className="px-4 py-2 rounded-xl bg-[#C8C0F5] text-sm font-medium text-[#2D2480] hover:bg-[#B5AAF0] transition-all">
            Ver analytics →
          </Link>
        </div>
      </div>
    )
  }

  // Adapta FlashcardResponse para o tipo Flashcard do componente
  const cardForComponent = currentCard ? {
    id: currentCard.id,
    deckId: currentCard.deck_id,
    front: currentCard.front,
    back: currentCard.back,
    hint: currentCard.hint,
    tags: currentCard.tags,
    createdAt: currentCard.created_at,
    updatedAt: currentCard.updated_at,
  } : null

  return (
    <div className="max-w-xl mx-auto flex flex-col gap-6">

      {/* Header */}
      <div className="flex items-center gap-3">
        <Link href={`/decks/${deckId}`}
          className="w-8 h-8 rounded-lg border border-[#E8E8E8] bg-white flex items-center justify-center text-[#6A6A6A] hover:bg-[#F5F3FF] hover:border-[#C8C0F5] hover:text-[#5A4FCF] transition-all">
          <ArrowLeft size={15} />
        </Link>
        <div className="flex-1">
          <p className="text-sm font-medium text-[#1A1A1A]">{deck?.title ?? "Carregando..."}</p>
          <p className="text-xs text-[#AAAAAA]">Sessão de revisão · FSRS ativo</p>
        </div>
        <div className="flex gap-4 text-center">
          {[
            { num: correct, label: "acertos", cls: "text-[#2A7A4A]" },
            { num: wrong, label: "erros", cls: "text-[#C45A20]" },
            { num: total - currentIndex, label: "restantes", cls: "text-[#AAAAAA]" },
          ].map(({ num, label, cls }) => (
            <div key={label}>
              <p className={cn("text-base font-medium", cls)}>{num}</p>
              <p className="text-[10px] text-[#CCCCCC]">{label}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Progress */}
      <div className="h-1.5 bg-[#EBEBEB] rounded-full overflow-hidden">
        <div className="h-full bg-[#C8C0F5] rounded-full transition-all duration-500"
          style={{ width: `${progressPct}%` }} />
      </div>

      <p className="text-xs text-center text-[#AAAAAA]">Card {currentIndex + 1} de {total}</p>

      {/* Flashcard */}
      {cardForComponent && (
        <FlashCard card={cardForComponent} isFlipped={isFlipped} onClick={() => !isFlipped && setIsFlipped(true)} />
      )}

      <p className={cn(
        "text-xs text-center text-[#CCCCCC] flex items-center justify-center gap-1 transition-opacity",
        isFlipped && "opacity-30"
      )}>
        <span>↩</span> espaço ou clique para revelar
      </p>

      <RatingButtons onRate={handleRate} disabled={!isFlipped || submitting} />

      <p className="text-[10px] text-center text-[#DDDDDD]">
        Atalhos: espaço = revelar · 1-4 = avaliar
      </p>

      <div className="flex items-center justify-center gap-2">
        {[{ icon: Flag, label: "Sinalizar" }, { icon: Edit2, label: "Editar" }, { icon: SkipForward, label: "Pular" }]
          .map(({ icon: Icon, label }) => (
            <button key={label} title={label}
              className="w-9 h-9 rounded-xl border border-[#E8E8E8] bg-white flex items-center justify-center text-[#AAAAAA] hover:bg-[#F5F3FF] hover:border-[#C8C0F5] hover:text-[#5A4FCF] transition-all">
              <Icon size={15} />
            </button>
          ))}
      </div>
    </div>
  )
}
