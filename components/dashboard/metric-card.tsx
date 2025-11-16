"use client"

import { Card, CardContent } from "@/components/ui/card"
import { type LucideIcon } from "lucide-react"

interface MetricCardProps {
  title: string
  value: string
  icon: LucideIcon
  trend?: number
  trendLabel?: string
  color: "blue" | "green" | "cyan" | "purple" | "red" | "orange"
}

const colorMap = {
  blue: "bg-blue-500/10 text-blue-500",
  green: "bg-green-500/10 text-green-500",
  cyan: "bg-cyan-500/10 text-cyan-500",
  purple: "bg-purple-500/10 text-purple-500",
  red: "bg-red-500/10 text-red-500",
  orange: "bg-orange-500/10 text-orange-500",
}

export default function MetricCard({ title, value, icon: Icon, trend, trendLabel, color }: MetricCardProps) {

  return (
    <Card className="border border-border/40 bg-card/50 hover:bg-card/80 transition-colors" role="group" aria-label={title}>
      <CardContent className="pt-3 md:pt-6">
        <div className="space-y-2 md:space-y-4">
          <div className="flex items-start justify-between gap-2 md:gap-3">
            <div className="flex items-center gap-2 md:gap-3 flex-1">
              <div className={`p-1.5 md:p-2 rounded-lg ${colorMap[color]} shrink-0`} aria-hidden="true">
                <Icon size={18} />
              </div>
              <div className="flex-1">
                <p className="text-foreground text-xs md:text-sm font-medium leading-tight">{title}</p>
              </div>
            </div>
          </div>
          <div>
            <p className="text-foreground font-bold text-lg md:text-2xl lg:text-3xl">{value}</p>
            {trendLabel && <p className="text-foreground text-xs md:text-sm mt-1">{trendLabel}</p>}
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
