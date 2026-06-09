"use client"

import { cn, ratingConfig } from "@/lib/utils"
import type { ReviewRating } from "@/types"

interface RatingButtonsProps {
  onRate: (rating: ReviewRating) => void
  disabled?: boolean
}

// Botões de avaliação do FSRS — 1 (Again) a 4 (Easy)
// Por que 4 níveis e não apenas Certo/Errado?
// O FSRS precisa da CONFIANÇA da resposta, não só se acertou.
// "Lembrei, mas custou muito" agenda revisão mais cedo do que "foi óbvio".
// Isso é o que torna o algoritmo mais preciso que o SM-2.

export function RatingButtons({ onRate, disabled }: RatingButtonsProps) {
  const ratings: ReviewRating[] = [1, 2, 3, 4]

  return (
    <div className="w-full max-w-xl mx-auto">
      <p className={cn(
        "text-xs text-center text-[#AAAAAA] mb-3 transition-opacity",
        disabled && "opacity-30"
      )}>
        como você foi neste card?
      </p>
      <div className="grid grid-cols-4 gap-2.5">
        {ratings.map((rating) => {
          const cfg = ratingConfig[rating]
          return (
            <button
              key={rating}
              onClick={() => !disabled && onRate(rating)}
              disabled={disabled}
              className={cn(
                "rounded-2xl py-3 px-2 flex flex-col items-center gap-1.5",
                "border-2 transition-all active:scale-95",
                "disabled:opacity-30 disabled:cursor-not-allowed",
                cfg.bg, cfg.border,
                !disabled && "hover:brightness-95"
              )}
              aria-label={`${cfg.label} — ${cfg.sub}`}
            >
              <span className="text-xl" aria-hidden="true">{cfg.emoji}</span>
              <span className={cn("text-xs font-medium", cfg.text)}>{cfg.label}</span>
              <span className={cn("text-[10px]", cfg.text, "opacity-70")}>{cfg.sub}</span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
