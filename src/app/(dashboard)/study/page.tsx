"use client"

import { useEffect } from "react"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { useDecks } from "@/lib/hooks/useDecks"
import { cn, deckColorMap } from "@/lib/utils"
import type { DeckResponse } from "@/lib/api/decks"

const deckEmojis: Record<string, string> = {
  english: "🇬🇧", português: "🇧🇷", espanhol: "🇪🇸",
  code: "💻", python: "🐍", react: "⚛️",
  math: "🔢", sql: "🗃️", dados: "📊",
  default: "📚",
}

function getDeckEmoji(title: string): string {
  const lower = title.toLowerCase()
  for (const [key, emoji] of Object.entries(deckEmojis)) {
    if (lower.includes(key)) return emoji
  }
  return deckEmojis.default
}

export default function StudyPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const preSelectedDeck = searchParams.get("deck")

  const { data: decks = [], isLoading } = useDecks()

  // Se veio com ?deck= na URL, redireciona direto para a sessão
  useEffect(() => {
    if (preSelectedDeck) {
      router.push(`/study/${preSelectedDeck}`)
    }
  }, [preSelectedDeck, router])

  const decksWithDue = decks.filter((d: DeckResponse) => d.due_count > 0)
  const decksUpToDate = decks.filter((d: DeckResponse) => d.due_count === 0)
  const totalDue = decks.reduce((sum: number, d: DeckResponse) => sum + d.due_count, 0)

  if (isLoading || preSelectedDeck) {
    return (
      <div className="max-w-2xl flex flex-col gap-4">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-20 bg-[#F5F5F5] rounded-2xl animate-pulse" />
        ))}
      </div>
    )
  }

  if (decks.length === 0) {
    return (
      <div className="max-w-2xl flex flex-col items-center gap-4 pt-12 text-center">
        <div className="text-5xl">📚</div>
        <h2 className="text-lg font-medium text-[#1A1A1A]">Nenhum deck ainda</h2>
        <p className="text-sm text-[#AAAAAA]">Crie seu primeiro deck para começar a estudar</p>
        <Link href="/decks"
          className="px-4 py-2 rounded-xl bg-[#C8C0F5] text-sm font-medium text-[#2D2480] hover:bg-[#B5AAF0] transition-all">
          Criar deck
        </Link>
      </div>
    )
  }

  return (
    <div className="max-w-2xl flex flex-col gap-6">

      <div>
        <h2 className="text-lg font-medium text-[#1A1A1A]">Estudar agora</h2>
        <p className="text-sm text-[#AAAAAA] mt-1">
          {totalDue > 0
            ? `${totalDue} cards para revisar hoje em ${decksWithDue.length} deck${decksWithDue.length > 1 ? "s" : ""}`
            : "Tudo em dia! Nenhum card pendente."}
        </p>
      </div>

      {decksWithDue.length > 0 && (
        <div className="flex flex-col gap-3">
          <p className="text-xs font-medium text-[#AAAAAA] uppercase tracking-wider">Para revisar hoje</p>
          {decksWithDue.map((deck: DeckResponse) => {
            const colors = deckColorMap[deck.cover_color]
            return (
              <Link key={deck.id} href={`/study/${deck.id}`}
                className={cn(
                  "flex items-center gap-4 p-4 rounded-2xl border-2 transition-all hover:scale-[1.01] hover:shadow-sm",
                  colors.bg, colors.border
                )}>
                <div className="text-3xl">{getDeckEmoji(deck.title)}</div>
                <div className="flex-1">
                  <p className={cn("font-medium text-sm", colors.text)}>{deck.title}</p>
                  <p className="text-xs text-[#6A6A6A] mt-0.5">{deck.card_count} cards no total</p>
                </div>
                <div className="text-right">
                  <div className={cn("text-lg font-medium", colors.text)}>{deck.due_count}</div>
                  <div className="text-[10px] text-[#6A6A6A]">para revisar</div>
                </div>
                <div className={cn("w-8 h-8 rounded-xl flex items-center justify-center text-sm", colors.text, "bg-white/50")}>
                  ▶
                </div>
              </Link>
            )
          })}
        </div>
      )}

      {decksUpToDate.length > 0 && (
        <div className="flex flex-col gap-2">
          <p className="text-xs font-medium text-[#AAAAAA] uppercase tracking-wider">Em dia ✓</p>
          {decksUpToDate.map((deck: DeckResponse) => (
            <div key={deck.id}
              className="flex items-center gap-3 p-3.5 rounded-xl border border-[#EBEBEB] bg-white opacity-60">
              <div className="text-xl">{getDeckEmoji(deck.title)}</div>
              <div className="flex-1">
                <p className="text-sm font-medium text-[#1A1A1A]">{deck.title}</p>
                <p className="text-xs text-[#AAAAAA]">{deck.card_count} cards</p>
              </div>
              <span className="text-xs text-[#6DD4A4] font-medium">✓ em dia</span>
            </div>
          ))}
        </div>
      )}

    </div>
  )
}