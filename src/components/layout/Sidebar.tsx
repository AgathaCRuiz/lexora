"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { Brain, LayoutDashboard, CreditCard, Play, Bot, BarChart2, Upload, Target, Settings } from "lucide-react"
import { cn } from "@/lib/utils"
import { routes } from "@/config/site"
import type { LucideIcon } from "lucide-react"

interface NavItem {
  icon: LucideIcon
  label: string
  href: string
  exact?: boolean
}

const navItems: NavItem[] = [
  { icon: LayoutDashboard, label: "Dashboard",  href: routes.dashboard,  exact: true },
  { icon: CreditCard,      label: "Meus Decks", href: routes.decks },
  { icon: Play,            label: "Estudar",    href: "/study" },
  { icon: Bot,             label: "Tutor IA",   href: routes.tutor },
  { icon: BarChart2,       label: "Analytics",  href: routes.analytics },
  { icon: Upload,          label: "Upload PDF", href: routes.upload },
  { icon: Target,          label: "Metas",      href: "/goals" },
]

export function Sidebar() {
  const pathname = usePathname()

  const isActive = (href: string, exact?: boolean) =>
    exact ? pathname === href : pathname.startsWith(href)

  return (
    <aside className="w-16 flex flex-col items-center py-5 gap-1 bg-white border-r border-[#EBEBEB] flex-shrink-0">
      <Link href={routes.dashboard} aria-label="Lexora Home"
        className="mb-5 flex items-center justify-center w-9 h-9 rounded-[10px] bg-[#C8C0F5] hover:bg-[#B5AAF0] transition-colors">
        <Brain size={18} className="text-[#3A2E7A]" aria-hidden="true" />
      </Link>

      <nav className="flex flex-col gap-1 flex-1" aria-label="Navegação principal">
        {navItems.map((item) => (
          <Link key={item.href} href={item.href} aria-label={item.label} title={item.label}
            className={cn(
              "w-10 h-10 rounded-xl flex items-center justify-center transition-all",
              "text-[#AAAAAA] hover:bg-[#F5F3FF] hover:text-[#7B6FD4]",
              isActive(item.href, item.exact) && "bg-[#EDE9FF] text-[#5A4FCF]"
            )}>
            <item.icon size={18} aria-hidden="true" />
          </Link>
        ))}
      </nav>

      <div className="flex flex-col items-center gap-2">
        <Link href="/settings" aria-label="Configurações" title="Configurações"
          className="w-10 h-10 rounded-xl flex items-center justify-center text-[#AAAAAA] hover:bg-[#F5F3FF] hover:text-[#7B6FD4] transition-all">
          <Settings size={18} aria-hidden="true" />
        </Link>
        <button className="w-9 h-9 rounded-full bg-[#EDE9FF] flex items-center justify-center text-[#5A4FCF] text-xs font-medium hover:bg-[#D8D2F8] transition-colors"
          aria-label="Perfil do usuário">
          AG
        </button>
      </div>
    </aside>
  )
}
