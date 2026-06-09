"use client"

// StreakBar mostra os últimos 7 dias de estudo
// Recebe os dias como array de booleanos: true = estudou, false = não estudou

interface StreakBarProps {
  streak: number
  goal: number
  weekActivity: boolean[] // 7 elementos: [seg, ter, qua, qui, sex, sab, dom]
}

const DAY_LABELS = ["S", "T", "Q", "Q", "S", "S", "D"]

export function StreakBar({ streak, goal, weekActivity }: StreakBarProps) {
  const todayIndex = new Date().getDay() === 0 ? 6 : new Date().getDay() - 1

  return (
    <div className="bg-white rounded-2xl border border-[#F0EEF8] p-4 flex items-center gap-4">
      <span className="text-3xl" role="img" aria-label="fogo">🔥</span>
      <div className="flex-1">
        <p className="text-sm font-medium text-[#1A1A1A]">
          {streak} {streak === 1 ? "dia" : "dias"} de sequência!
        </p>
        <p className="text-xs text-[#AAAAAA] mt-0.5">
          Meta: {goal} dias · {Math.max(0, goal - streak)} dias restantes
        </p>
      </div>
      <div className="flex gap-1.5" aria-label="Atividade da semana">
        {DAY_LABELS.map((label, i) => {
          const isToday = i === todayIndex
          const isDone = weekActivity[i]
          return (
            <div
              key={i}
              title={isDone ? "Estudou neste dia" : isToday ? "Hoje" : "Não estudou"}
              className={[
                "w-8 h-8 rounded-full flex items-center justify-center text-[10px] font-medium transition-all",
                isDone && !isToday ? "bg-[#C8C0F5] text-[#2D2480]" : "",
                isToday && isDone ? "bg-[#5A4FCF] text-white ring-2 ring-[#C8C0F5]" : "",
                isToday && !isDone ? "bg-white border-2 border-[#C8C0F5] text-[#5A4FCF]" : "",
                !isDone && !isToday ? "bg-[#F5F5F5] text-[#CCCCCC]" : "",
              ].join(" ")}
            >
              {label}
            </div>
          )
        })}
      </div>
    </div>
  )
}
