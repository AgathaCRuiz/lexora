import { type ClassValue, clsx } from "clsx"
import { twMerge } from "tailwind-merge"
import type { DeckColor, ReviewRating } from "@/types"

// cn() — utilitário padrão do shadcn/ui
// Combina classes do Tailwind sem conflitos (ex: p-2 + p-4 = p-4, não os dois)
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

// Cores dos decks mapeadas para classes Tailwind
export const deckColorMap: Record<DeckColor, { bg: string; text: string; border: string }> = {
  purple: { bg: "bg-[#EDE9FF]", text: "text-[#3A2E7A]", border: "border-[#C8C0F5]" },
  peach:  { bg: "bg-[#FDE8DC]", text: "text-[#7A2E0E]", border: "border-[#F4A98A]" },
  mint:   { bg: "bg-[#D9F3E8]", text: "text-[#0F4A30]", border: "border-[#6DD4A4]" },
  sky:    { bg: "bg-[#D6EEFF]", text: "text-[#0A3D6B]", border: "border-[#5BA8D4]" },
  amber:  { bg: "bg-[#FDF6DC]", text: "text-[#7A5E0E]", border: "border-[#F5D98A]" },
}

// Labels e cores dos ratings FSRS
export const ratingConfig: Record<ReviewRating, {
  label: string; emoji: string; sub: string
  bg: string; border: string; text: string
}> = {
  1: { label: "Errei",   emoji: "😓", sub: "não lembrei",   bg: "bg-[#FDE8DC]", border: "border-[#F4A98A]", text: "text-[#7A2E0E]" },
  2: { label: "Difícil", emoji: "😅", sub: "custou lembrar", bg: "bg-[#FDF6DC]", border: "border-[#F5D98A]", text: "text-[#7A5E0E]" },
  3: { label: "Bom",     emoji: "🙂", sub: "lembrei",        bg: "bg-[#D9F3E8]", border: "border-[#6DD4A4]", text: "text-[#0F4A30]" },
  4: { label: "Fácil",   emoji: "😄", sub: "foi óbvio",      bg: "bg-[#EDE9FF]", border: "border-[#C8C0F5]", text: "text-[#2D2480]" },
}

// Formata duração em minutos para string legível
export function formatDuration(minutes: number): string {
  if (minutes < 60) return `${minutes}min`
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  return m > 0 ? `${h}h ${m}min` : `${h}h`
}

// Formata data relativa (hoje, ontem, X dias atrás)
export function formatRelativeDate(isoDate: string): string {
  const date = new Date(isoDate)
  const now = new Date()
  const diffMs = now.getTime() - date.getTime()
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24))
  if (diffDays === 0) return "hoje"
  if (diffDays === 1) return "ontem"
  if (diffDays < 7) return `${diffDays} dias atrás`
  return date.toLocaleDateString("pt-BR", { day: "2-digit", month: "short" })
}

// Calcula porcentagem de progresso da sessão
export function sessionProgress(current: number, total: number): number {
  if (total === 0) return 0
  return Math.round((current / total) * 100)
}
