"use client"

import { usePathname } from "next/navigation"
import { Bell } from "lucide-react"

// Mapa de rotas para títulos legíveis
const pageTitles: Record<string, { title: string; sub?: string }> = {
  "/dashboard": { title: "Dashboard", sub: "Visão geral dos seus estudos" },
  "/decks":     { title: "Meus Decks", sub: "Gerencie suas coleções" },
  "/analytics": { title: "Analytics", sub: "Análise do seu progresso" },
  "/tutor":     { title: "Tutor IA", sub: "Seu assistente de aprendizado" },
  "/upload":    { title: "Upload PDF", sub: "Gere cards com IA" },
  "/goals":     { title: "Metas", sub: "Acompanhe seus objetivos" },
}

export function Header() {
  const pathname = usePathname()
  const page = pageTitles[pathname] ?? { title: "Lexora" }

  return (
    <header className="h-14 flex items-center justify-between px-6 bg-white border-b border-[#EBEBEB] flex-shrink-0">
      <div>
        <h1 className="text-[15px] font-medium text-[#1A1A1A]">{page.title}</h1>
        {page.sub && <p className="text-[11px] text-[#AAAAAA]">{page.sub}</p>}
      </div>
      <div className="flex items-center gap-2">
        <button
          className="w-8 h-8 rounded-lg flex items-center justify-center text-[#AAAAAA] hover:bg-[#F5F3FF] hover:text-[#7B6FD4] transition-all relative"
          aria-label="Notificações"
        >
          <Bell size={16} aria-hidden="true" />
          {/* Ponto de notificação não lida */}
          <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 bg-[#F4A98A] rounded-full" aria-hidden="true" />
        </button>
      </div>
    </header>
  )
}
