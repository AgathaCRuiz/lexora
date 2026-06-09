"use client"

import { useState } from "react"
import { useAuthStore } from "@/lib/stores/auth.store"
import { useQuery } from "@tanstack/react-query"
import apiClient from "@/lib/api/client"

interface Goal {
  id: string
  title: string
  type: "daily_cards" | "weekly_days" | "streak" | "total_cards"
  target: number
  current: number
  icon: string
  color: "purple" | "peach" | "mint" | "sky" | "amber"
  unit: string
}

const colorMap = {
  purple: { bg: "bg-[#EDE9FF]", bar: "bg-[#7B6FD4]", text: "text-[#3A2E7A]", light: "bg-[#C8C0F5]" },
  peach:  { bg: "bg-[#FDE8DC]", bar: "bg-[#F4A98A]", text: "text-[#7A2E0E]", light: "bg-[#FCCFB8]" },
  mint:   { bg: "bg-[#D9F3E8]", bar: "bg-[#6DD4A4]", text: "text-[#0F4A30]", light: "bg-[#B8EDD4]" },
  sky:    { bg: "bg-[#D6EEFF]", bar: "bg-[#5BA8D4]", text: "text-[#0A3D6B]", light: "bg-[#AADAFF]" },
  amber:  { bg: "bg-[#FDF6DC]", bar: "bg-[#F5D98A]", text: "text-[#7A5E0E]", light: "bg-[#FAE9A0]" },
}

// ✅ Hooks customizados fora do componente é permitido — eles só chamam useQuery internamente
function useStats() {
  return useQuery({
    queryKey: ["analytics", "overview"],
    queryFn: async () => {
      const res = await apiClient.get("/analytics/overview")
      return res.data.data
    },
  })
}

function useDailyStats() {
  return useQuery({
    queryKey: ["analytics", "daily", 7],
    queryFn: async () => {
      const res = await apiClient.get("/analytics/daily?days=7")
      return res.data.data
    },
  })
}

export default function GoalsPage() {
  // ✅ Todos os hooks chamados aqui dentro
  const { user, updateUser } = useAuthStore()  // ← adicionou updateUser
  const { data: stats } = useStats()
  const { data: daily = [] } = useDailyStats()

  const [editingGoal, setEditingGoal] = useState<string | null>(null)
  const [tempTarget, setTempTarget] = useState(0)

  const settings = (user?.settings ?? {}) as Record<string, number>

  const [goals, setGoals] = useState<Goal[]>(() => [
    {
      id: "daily_cards",
      title: "Cards por dia",
      type: "daily_cards",
      target: settings.daily_cards_goal ?? 20,
      current: daily[daily.length - 1]?.cards_reviewed ?? 0,
      icon: "🗂️",
      color: "purple",
      unit: "cards",
    },
    {
      id: "weekly_days",
      title: "Dias de estudo por semana",
      type: "weekly_days",
      target: settings.weekly_days_goal ?? 5,
      current: daily.filter((d: { cards_reviewed: number }) => d.cards_reviewed > 0).length,
      icon: "📅",
      color: "sky",
      unit: "dias",
    },
    {
      id: "streak",
      title: "Sequência de dias",
      type: "streak",
      target: settings.streak_goal ?? 30,
      current: stats?.current_streak ?? 0,
      icon: "🔥",
      color: "peach",
      unit: "dias",
    },
    {
      id: "total_cards",
      title: "Total de revisões",
      type: "total_cards",
      target: settings.total_reviews_goal ?? 500,
      current: stats?.total_reviews ?? 0,
      icon: "🏆",
      color: "mint",
      unit: "revisões",
    },
  ])

  // ✅ Função dentro do componente — tem acesso ao updateUser
  const saveTargetToAPI = async (goalId: string, target: number) => {
    try {
      const res = await apiClient.patch("/auth/me", {
        settings: { [`${goalId}_goal`]: target }
      })
      updateUser({ settings: res.data.data.settings })
    } catch (err) {
      console.error("Erro ao salvar meta:", err)
    }
  }

  const handleEditStart = (goal: Goal) => {
    setEditingGoal(goal.id)
    setTempTarget(goal.target)
  }

  const handleEditSave = async (goalId: string) => {
    setGoals((prev) =>
      prev.map((g) => (g.id === goalId ? { ...g, target: tempTarget } : g))
    )
    setEditingGoal(null)
    await saveTargetToAPI(goalId, tempTarget)
  }

  const completedGoals = goals.filter((g) => g.current >= g.target).length

  return (
    <div className="max-w-2xl flex flex-col gap-6">
      <div className="flex items-start justify-between">
        <div>
          <h2 className="text-lg font-medium text-[#1A1A1A]">Suas metas</h2>
          <p className="text-sm text-[#AAAAAA] mt-1">
            {completedGoals} de {goals.length} metas atingidas
          </p>
        </div>
        {completedGoals === goals.length && goals.length > 0 && (
          <div className="bg-[#D9F3E8] border border-[#6DD4A4] rounded-xl px-3 py-1.5">
            <p className="text-xs font-medium text-[#0F4A30]">🎉 Todas as metas atingidas!</p>
          </div>
        )}
      </div>

      <div className="bg-white rounded-2xl border border-[#F0EEF8] p-5">
        <div className="flex items-center justify-between mb-3">
          <p className="text-sm font-medium text-[#1A1A1A]">Progresso geral</p>
          <p className="text-sm text-[#7B6FD4] font-medium">
            {Math.round((completedGoals / goals.length) * 100)}%
          </p>
        </div>
        <div className="h-2.5 bg-[#F5F5F5] rounded-full overflow-hidden">
          <div
            className="h-full bg-[#C8C0F5] rounded-full transition-all duration-700"
            style={{ width: `${Math.round((completedGoals / goals.length) * 100)}%` }}
          />
        </div>
        <div className="flex justify-between mt-2">
          <span className="text-xs text-[#AAAAAA]">{completedGoals} concluídas</span>
          <span className="text-xs text-[#AAAAAA]">{goals.length - completedGoals} pendentes</span>
        </div>
      </div>

      <div className="flex flex-col gap-3">
        {goals.map((goal) => {
          const colors = colorMap[goal.color]
          const pct = Math.min(100, Math.round((goal.current / goal.target) * 100))
          const isDone = goal.current >= goal.target
          const isEditing = editingGoal === goal.id

          return (
            <div key={goal.id} className={`rounded-2xl border p-5 transition-all ${colors.bg} border-transparent`}>
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-3">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-xl ${colors.light}`}>
                    {isDone ? "✅" : goal.icon}
                  </div>
                  <div>
                    <p className={`text-sm font-medium ${colors.text}`}>{goal.title}</p>
                    <p className="text-xs text-[#6A6A6A] mt-0.5">
                      {goal.current} / {goal.target} {goal.unit}
                    </p>
                  </div>
                </div>

                {isEditing ? (
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      value={tempTarget}
                      onChange={(e) => setTempTarget(Number(e.target.value))}
                      min={1}
                      className="w-20 px-2 py-1 rounded-lg border border-[#E8E8E8] text-sm text-center bg-white focus:outline-none focus:border-[#C8C0F5]"
                    />
                    <button
                      onClick={() => handleEditSave(goal.id)}
                      className="text-xs bg-white px-2 py-1 rounded-lg text-[#5A4FCF] font-medium hover:bg-[#EDE9FF] transition-all">
                      ✓
                    </button>
                    <button
                      onClick={() => setEditingGoal(null)}
                      className="text-xs text-[#AAAAAA] hover:text-[#1A1A1A]">
                      ✕
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => handleEditStart(goal)}
                    className="text-xs text-[#6A6A6A] hover:text-[#1A1A1A] px-2 py-1 rounded-lg hover:bg-white/50 transition-all">
                    editar
                  </button>
                )}
              </div>

              <div className="h-2 bg-white/60 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-700 ${isDone ? "bg-[#6DD4A4]" : colors.bar}`}
                  style={{ width: `${pct}%` }}
                />
              </div>
              <div className="flex justify-between mt-1.5">
                <span className="text-[10px] text-[#6A6A6A]">{pct}% concluído</span>
                {!isDone && (
                  <span className="text-[10px] text-[#6A6A6A]">
                    faltam {goal.target - goal.current} {goal.unit}
                  </span>
                )}
              </div>
            </div>
          )
        })}
      </div>

      <div className="bg-white rounded-2xl border border-[#F0EEF8] p-4 flex gap-3">
        <span className="text-xl">💡</span>
        <div>
          <p className="text-sm font-medium text-[#1A1A1A]">Dica de consistência</p>
          <p className="text-xs text-[#6A6A6A] mt-1 leading-relaxed">
            Estudar 15-20 minutos por dia é mais eficaz do que sessões longas esporádicas.
            O algoritmo FSRS vai te lembrar dos cards no momento certo para maximizar a retenção.
          </p>
        </div>
      </div>
    </div>
  )
}