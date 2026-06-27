"use client"

import Link from "next/link"
import { cn, deckColorMap } from "@/lib/utils"
import type { DeckResponse } from "@/lib/api/decks"

interface DeckCardProps {
  deck: DeckResponse
  compact?: boolean
}

const deckEmojis: Record<string, string> = {
  english: "🇬🇧", português: "🇧🇷", espanhol: "🇪🇸", spanish: "🇪🇸",
  code: "💻", python: "🐍", react: "⚛️", sql: "🗃️", dados: "📊",
  math: "🔢", history: "📜", science: "🔬", default: "📚",
}

function getDeckEmoji(title: string): string {
  const lower = title.toLowerCase()
  for (const [key, emoji] of Object.entries(deckEmojis)) {
    if (lower.includes(key)) return emoji
  }
  return deckEmojis.default
}

export function DeckCard({ deck, compact = false }: DeckCardProps) {
  const colors = deckColorMap[deck.cover_color] ?? deckColorMap.purple

  if (compact) {
    return (
      <Link
        href={`/decks/${deck.id}`}
        className="flex items-center gap-3 p-3 rounded-xl border border-transparent hover:border-[#E8E4FF] hover:bg-[#FAF9FF] transition-all group"
      >
        <div className={cn("w-9 h-9 rounded-xl flex items-center justify-center text-lg flex-shrink-0", colors.bg)}>
          {getDeckEmoji(deck.title)}
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium text-[#1A1A1A] truncate">{deck.title}</p>
          <p className="text-xs text-[#AAAAAA] mt-0.5">{deck.card_count} cards</p>
        </div>
        {deck.due_count > 0 && (
          <span className={cn(
            "text-xs font-medium px-2 py-0.5 rounded-full flex-shrink-0",
            deck.due_count > 20 ? "bg-[#FDE8DC] text-[#C45A20]" : "bg-[#EDE9FF] text-[#5A4FCF]"
          )}>
            {deck.due_count} hoje
          </span>
        )}
      </Link>
    )
  }

  return (
    <Link
      href={`/decks/${deck.id}`}
      className={cn(
        "block rounded-2xl p-5 border-2 transition-all hover:scale-[1.02] hover:shadow-sm active:scale-[0.99]",
        colors.bg, colors.border
      )}
    >
      <div className="text-3xl mb-3">{getDeckEmoji(deck.title)}</div>
      <h3 className={cn("font-medium text-base leading-tight", colors.text)}>{deck.title}</h3>
      {deck.description && (
        <p className="text-xs text-[#6A6A6A] mt-1.5 line-clamp-2">{deck.description}</p>
      )}
      <div className="flex items-center justify-between mt-4">
        <span className="text-xs text-[#AAAAAA]">{deck.card_count} cards</span>
        {deck.due_count > 0 && (
          <span className="text-xs font-medium bg-white/60 px-2 py-0.5 rounded-full text-[#5A4FCF]">
            {deck.due_count} para revisar
          </span>
        )}
      </div>
    </Link>
  )
}
