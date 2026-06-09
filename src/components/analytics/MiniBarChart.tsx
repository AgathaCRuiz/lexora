"use client"

import { cn } from "@/lib/utils"

interface MiniBarChartProps {
  data: { label: string; value: number; isToday?: boolean }[]
  className?: string
}

export function MiniBarChart({ data, className }: MiniBarChartProps) {
  const max = Math.max(...data.map((d) => d.value), 1)

  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <div className="flex items-end gap-1.5 h-16">
        {data.map((d, i) => {
          const heightPct = Math.round((d.value / max) * 100)
          return (
            <div
              key={i}
              title={`${d.label}: ${d.value} cards`}
              className="flex-1 flex items-end"
            >
              <div
                className={cn(
                  "w-full rounded-t-[3px] transition-all",
                  d.isToday
                    ? "bg-[#F0EDFB] border-2 border-[#C8C0F5] border-b-0"
                    : i % 2 === 0 ? "bg-[#EDE9FF]" : "bg-[#C8C0F5]"
                )}
                style={{ height: `${Math.max(heightPct, 8)}%` }}
              />
            </div>
          )
        })}
      </div>
      <div className="flex gap-1.5">
        {data.map((d, i) => (
          <div
            key={i}
            className={cn(
              "flex-1 text-center text-[10px]",
              d.isToday ? "text-[#7B6FD4] font-medium" : "text-[#CCCCCC]"
            )}
          >
            {d.label}
          </div>
        ))}
      </div>
    </div>
  )
}
