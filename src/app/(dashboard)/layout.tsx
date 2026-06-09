import { Sidebar } from "@/components/layout/Sidebar"
import { Header } from "@/components/layout/Header"

// Layout do dashboard — envolve todas as rotas autenticadas
// O App Router reutiliza layouts automaticamente entre rotas do grupo (dashboard)
// sem re-montar — navegação entre /dashboard, /decks, /study é instantânea

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex h-screen overflow-hidden bg-[#F7F5F0]">
      <Sidebar />
      <div className="flex flex-col flex-1 overflow-hidden">
        <Header />
        <main className="flex-1 overflow-y-auto p-6 lg:p-8">
          {children}
        </main>
      </div>
    </div>
  )
}
