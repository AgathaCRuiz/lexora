"use client"

import { useQuery } from "@tanstack/react-query"
import apiClient from "@/lib/api/client"
import { StatCard } from "@/components/shared/StatCard"

function useOverviewStats() {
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
    queryKey: ["analytics", "daily", 30],
    queryFn: async () => {
      const res = await apiClient.get("/analytics/daily?days=30")
      return res.data.data
    },
  })
}

export default function AnalyticsPage() {
  const { data: stats, isLoading } = useOverviewStats()
  const { data: daily = [] } = useDailyStats()

  // Monta dados para o gráfico de barras
  const last7 = daily.slice(-7)
  const maxVal = Math.max(...last7.map((d: { cards_reviewed: number }) => d.cards_reviewed), 1)

  return (
    <div className="max-w-5xl flex flex-col gap-5">
      <div>
        <h2 className="text-lg font-medium text-[#1A1A1A]">Seu progresso</h2>
        <p className="text-sm text-[#AAAAAA] mt-0.5">Análise completa dos seus estudos</p>
      </div>

      {/* Overview stats — dados reais da API */}
      {isLoading ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 bg-[#F5F5F5] rounded-2xl animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <StatCard
            label="Total revisado"
            value={stats?.total_reviews ?? 0}
            icon="📊" color="purple"
          />
          <StatCard
            label="Média de acerto"
            value={stats ? `${Math.round(stats.average_correct_rate * 100)}%` : "—"}
            delta={stats?.average_correct_rate > 0.7 ? "ótimo!" : undefined}
            deltaUp
            icon="🎯" color="mint"
          />
          <StatCard
            label="Dias consecutivos"
            value={stats?.current_streak ?? 0}
            delta={stats?.longest_streak ? `recorde: ${stats.longest_streak}` : undefined}
            icon="🔥" color="peach"
          />
          <StatCard
            label="Cards por IA"
            value={stats?.cards_created_by_ai ?? 0}
            delta="gerados automaticamente"
            icon="🧠" color="sky"
          />
        </div>
      )}

      {/* Gráfico de barras — últimos 7 dias */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white rounded-2xl border border-[#F0EEF8] p-5">
          <h3 className="text-sm font-medium text-[#1A1A1A] mb-4">Revisões — últimos 7 dias</h3>
          {last7.length === 0 ? (
            <div className="h-32 flex items-center justify-center">
              <p className="text-sm text-[#AAAAAA]">Nenhuma revisão ainda</p>
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              {last7.map((day: { date: string; cards_reviewed: number; correct_rate: number }, i: number) => (
                <div key={i} className="flex items-center gap-3">
                  <span className="text-xs text-[#AAAAAA] w-20 flex-shrink-0">
                    {new Date(day.date).toLocaleDateString("pt-BR", { weekday: "short", day: "2-digit" })}
                  </span>
                  <div className="flex-1 bg-[#F5F5F5] rounded-full h-5 overflow-hidden">
                    <div
                      className="h-full bg-[#C8C0F5] rounded-full transition-all duration-500 flex items-center justify-end pr-2"
                      style={{ width: `${Math.round((day.cards_reviewed / maxVal) * 100)}%` }}
                    >
                      {day.cards_reviewed > 0 && (
                        <span className="text-[10px] text-[#2D2480] font-medium">{day.cards_reviewed}</span>
                      )}
                    </div>
                  </div>
                  <span className="text-xs text-[#AAAAAA] w-10 text-right flex-shrink-0">
                    {Math.round(day.correct_rate * 100)}%
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Resumo geral */}
        <div className="bg-white rounded-2xl border border-[#F0EEF8] p-5">
          <h3 className="text-sm font-medium text-[#1A1A1A] mb-4">Resumo geral</h3>
          <div className="flex flex-col gap-3">
            {[
              { label: "Total de decks",       value: stats?.total_decks ?? 0,        icon: "🗂️" },
              { label: "Total de cards",        value: stats?.total_cards ?? 0,        icon: "📇" },
              { label: "Total de revisões",     value: stats?.total_reviews ?? 0,      icon: "🔄" },
              { label: "Maior sequência",       value: `${stats?.longest_streak ?? 0} dias`, icon: "🏆" },
            ].map(({ label, value, icon }) => (
              <div key={label} className="flex items-center justify-between py-2 border-b border-[#F5F5F5] last:border-0">
                <div className="flex items-center gap-2">
                  <span>{icon}</span>
                  <span className="text-sm text-[#6A6A6A]">{label}</span>
                </div>
                <span className="text-sm font-medium text-[#1A1A1A]">{value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Info sobre próximas features */}
      <div className="bg-[#F5F3FF] rounded-2xl border border-[#E0DAF8] p-4 text-sm text-[#5A4FCF]">
        💡 Heatmap de atividade e gráficos avançados com Recharts estão planejados para a próxima fase do projeto.
      </div>
    </div>
  )
}
