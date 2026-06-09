"use client"

import { cn } from "@/lib/utils"
import type { Flashcard } from "@/types"

interface FlashCardProps {
  card: Flashcard
  isFlipped: boolean
  onClick: () => void
}

// Componente do flashcard com animação de flip 3D
// A animação usa CSS transform: rotateY — puro CSS, zero JS, 60fps garantido.
//
// Estrutura:
//   .wrapper [perspective] 
//     .inner [transform-style: preserve-3d, transition]
//       .front [backface-visibility: hidden]
//       .back  [backface-visibility: hidden, rotateY(180deg) — começa escondida]
//
// Quando isFlipped=true, o .inner rotaciona 180deg, revelando o .back.

export function FlashCard({ card, isFlipped, onClick }: FlashCardProps) {
  return (
    <div
      className="w-full max-w-xl mx-auto perspective-1000 cursor-pointer select-none"
      onClick={onClick}
      onKeyDown={(e) => e.key === "Enter" || e.key === " " ? onClick() : null}
      role="button"
      tabIndex={0}
      aria-label={isFlipped ? "Card revelado — clique para esconder" : "Clique para revelar a resposta"}
    >
      <div
        className={cn(
          "relative transform-style-3d transition-transform duration-500 ease-in-out min-h-[200px]",
          isFlipped && "rotate-y-180"
        )}
        style={{ transformStyle: "preserve-3d" }}
      >
        {/* FRENTE */}
        <div
          className="absolute inset-0 backface-hidden rounded-2xl bg-white border border-[#F0EEF8] flex flex-col items-center justify-center p-8 min-h-[200px]"
          style={{ backfaceVisibility: "hidden" }}
        >
          <span className="text-[10px] font-medium tracking-widest text-[#7B6FD4] bg-[#F0EEF8] px-3 py-1 rounded-full uppercase mb-4">
            pergunta
          </span>
          <p className="text-3xl font-medium text-[#1A1A1A] text-center leading-tight">
            {card.front}
          </p>
          {card.hint && (
            <p className="text-sm text-[#AAAAAA] mt-4">{card.hint}</p>
          )}
          <p className="text-xs text-[#CCCCCC] mt-6">clique para revelar</p>
        </div>

        {/* VERSO */}
        <div
          className="absolute inset-0 backface-hidden rounded-2xl bg-[#EDE9FF] border border-[#C8C0F5] flex flex-col items-center justify-center p-8 min-h-[200px]"
          style={{ backfaceVisibility: "hidden", transform: "rotateY(180deg)" }}
        >
          <span className="text-[10px] font-medium tracking-widest text-[#5A4FCF] bg-[#C8C0F5] px-3 py-1 rounded-full uppercase mb-4">
            resposta
          </span>
          <p className="text-2xl font-medium text-[#2D2480] text-center leading-tight">
            {card.back}
          </p>
          {/* Exemplo de uso — muito importante para vocabulário */}
          {card.hint && (
            <div className="mt-5 bg-[#D8D2F8] rounded-xl px-4 py-3 max-w-sm">
              <p className="text-sm text-[#3A2E7A] italic text-center">{card.hint}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
