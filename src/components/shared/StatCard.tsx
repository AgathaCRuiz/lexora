import { cn } from "@/lib/utils"
import type { ReactNode } from "react"

interface StatCardProps {
  label: string
  value: string | number
  delta?: string
  deltaUp?: boolean
  icon?: ReactNode
  color?: "purple" | "peach" | "mint" | "sky" | "amber"
  className?: string
}

const colorMap = {
  purple: { bg: "bg-[#EDE9FF]", delta: "bg-[#C8C0F5] text-[#2D2480]" },
  peach:  { bg: "bg-[#FDE8DC]", delta: "bg-[#FCCFB8] text-[#7A2E0E]" },
  mint:   { bg: "bg-[#D9F3E8]", delta: "bg-[#B8EDD4] text-[#0F4A30]" },
  sky:    { bg: "bg-[#D6EEFF]", delta: "bg-[#AADAFF] text-[#0A3D6B]" },
  amber:  { bg: "bg-[#FDF6DC]", delta: "bg-[#FAE9A0] text-[#7A5E0E]" },
}

export function StatCard({ label, value, delta, deltaUp, icon, color = "purple", className }: StatCardProps) {
  const colors = colorMap[color]
  return (
    <div className={cn("rounded-2xl p-4", colors.bg, className)}>
      {icon && <div className="text-2xl mb-2">{icon}</div>}
      <p className="text-2xl font-medium text-[#1A1A1A]">{value}</p>
      <p className="text-xs text-[#6A6A6A] mt-1">{label}</p>
      {delta && (
        <span className={cn("inline-block text-[10px] font-medium px-2 py-0.5 rounded-full mt-2", colors.delta)}>
          {deltaUp ? "↑" : "→"} {delta}
        </span>
      )}
    </div>
  )
}
