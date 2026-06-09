"use client"

import Link from "next/link"
import { useAuthStore } from "@/lib/stores/auth.store"
import { useDecks } from "@/lib/hooks/useDecks"
import { DeckCard } from "@/components/shared/DeckCard"
import { StatCard } from "@/components/shared/StatCard"
import { StreakBar } from "@/components/shared/StreakBar"
import { MiniBarChart } from "@/components/analytics/MiniBarChart"
import { routes } from "@/config/site"
import { useQuery } from "@tanstack/react-query"
import apiClient from "@/lib/api/client"

// Hook para analytics overview
function useOverviewStats() {
  return useQuery({
    queryKey: ["analytics", "overview"],
    queryFn: async () => {
      const res = await apiClient.get("/analytics/overview")
      return res.data.data
    },
    staleTime: 1000 * 60 * 5,
  })
}

// Hook para stats diárias (gráfico)
function useDailyStats() {
  return useQuery({
    queryKey: ["analytics", "daily"],
    queryFn: async () => {
      const res = await apiClient.get("/analytics/daily?days=7")
      return res.data.data
    },
  })
}

export default function DashboardPage() {
  const { user } = useAuthStore()
  const { data: decks = [], isLoading: decksLoading } = useDecks()
  const { data: stats } = useOverviewStats()
  const { data: dailyStats = [] } = useDailyStats()

  const firstName = user?.name?.split(" ")[0] ?? "você"
  const totalDue = decks.reduce((sum: number, d: { due_count: number }) => sum + d.due_count, 0)

  // Hora do dia para saudação
  const hour = new Date().getHours()
  const greeting = hour < 12 ? "Bom dia" : hour < 18 ? "Boa tarde" : "Boa noite"

  // Monta dados do gráfico semanal
  const dayLabels = ["S", "T", "Q", "Q", "S", "S", "D"]
  const chartData = dayLabels.map((label, i) => {
    const stat = dailyStats[dailyStats.length - 7 + i]
    return {
      label,
      value: stat?.cards_reviewed ?? 0,
      isToday: i === (new Date().getDay() === 0 ? 6 : new Date().getDay() - 1),
    }
  })

  // Atividade semanal para o StreakBar
  const weekActivity = dayLabels.map((_, i) => {
    const stat = dailyStats[dailyStats.length - 7 + i]
    return (stat?.cards_reviewed ?? 0) > 0
  })

  return (
    <div className="flex flex-col gap-5 max-w-5xl">

      {/* Greeting */}
      <div className="flex items-start justify-between">
        <div>
          <h2 className="text-xl font-medium text-[#1A1A1A]">
            {greeting}, {firstName} 👋
          </h2>
          <p className="text-sm text-[#AAAAAA] mt-1">
            {totalDue > 0
              ? `${totalDue} cards para revisar hoje`
              : "Nenhum card pendente hoje — ótimo trabalho!"}
          </p>
        </div>
        <div className="flex gap-2">
          <Link href={routes.decks}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#E8E8E8] bg-white text-sm text-[#3A3A3A] hover:bg-[#F5F3FF] hover:border-[#C8C0F5] transition-all">
            + Novo deck
          </Link>
          {totalDue > 0 && (
            <Link href="/study"
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#C8C0F5] text-sm font-medium text-[#2D2480] hover:bg-[#B5AAF0] transition-all">
              ▶ Estudar agora
            </Link>
          )}
        </div>
      </div>

      {/* Streak */}
      <StreakBar
        streak={stats?.current_streak ?? 0}
        goal={30}
        weekActivity={weekActivity}
      />

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <StatCard label="Cards revisados"  value={stats?.total_reviews ?? 0}        icon="🗂️" color="purple" />
        <StatCard label="Taxa de acerto"   value={stats ? `${Math.round(stats.average_correct_rate * 100)}%` : "—"} icon="🎯" color="peach" />
        <StatCard label="Dias seguidos"    value={stats?.current_streak ?? 0}        icon="🔥" color="mint" />
        <StatCard label="Cards gerados IA" value={stats?.cards_created_by_ai ?? 0}   icon="✨" color="sky" />
      </div>

      {/* Decks + chart */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">

        <div className="lg:col-span-3 bg-white rounded-2xl border border-[#F0EEF8] p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-medium text-[#1A1A1A]">Meus decks</h3>
            <Link href={routes.decks} className="text-xs text-[#7B6FD4] hover:underline">ver todos →</Link>
          </div>

          {decksLoading ? (
            <div className="flex flex-col gap-2">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-14 bg-[#F5F5F5] rounded-xl animate-pulse" />
              ))}
            </div>
          ) : decks.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-sm text-[#AAAAAA]">Nenhum deck ainda</p>
              <Link href={routes.decks}
                className="inline-block mt-3 text-xs text-[#7B6FD4] hover:underline">
                Criar seu primeiro deck →
              </Link>
            </div>
          ) : (
            <div className="flex flex-col gap-1">
              {decks.slice(0, 4).map((deck: Parameters<typeof DeckCard>[0]["deck"]) => (
                <DeckCard key={deck.id} deck={deck} compact />
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-2 flex flex-col gap-4">

          <div className="bg-white rounded-2xl border border-[#F0EEF8] p-5">
            <div className="flex items-center justify-between mb-1">
              <h3 className="text-sm font-medium text-[#1A1A1A]">Revisões — semana</h3>
              <Link href={routes.analytics} className="text-xs text-[#7B6FD4] hover:underline">detalhes →</Link>
            </div>
            <MiniBarChart data={chartData} className="mt-3" />
          </div>

          <Link href={routes.tutor}
            className="bg-gradient-to-br from-[#EDE9FF] to-[#D9F3E8] rounded-2xl border border-[#E0DAF8] p-4 flex items-center gap-3 hover:border-[#C8C0F5] transition-all group">
            <div className="w-10 h-10 rounded-xl bg-[#C8C0F5] flex items-center justify-center flex-shrink-0 text-lg">🤖</div>
            <div>
              <p className="text-sm font-medium text-[#1A1A1A]">Tutor IA disponível</p>
              <p className="text-xs text-[#7B6FD4] mt-0.5">Powered by Groq (Llama 3.3 70B)</p>
            </div>
            <span className="ml-auto text-[#7B6FD4] group-hover:translate-x-0.5 transition-transform">→</span>
          </Link>

        </div>
      </div>
    </div>
  )
}
