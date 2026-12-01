import { EvilBarChart } from "@/components/evilcharts/charts/recharts-bar-chart"
import type { ChartConfig } from "@/components/evilcharts/ui/recharts-chart"
import { formatMinutes } from "@/lib/format"

type Point = { day: string; minutes: number }

function formatShortDate(dayKey: string): string {
  const [, month, day] = dayKey.split("-")
  return `${day}/${month}`
}

function formatLongDate(dayKey: string): string {
  const [year, month, day] = dayKey.split("-").map(Number)
  return new Date(year, month - 1, day).toLocaleDateString("pt-BR", { weekday: "short", day: "numeric", month: "short" })
}

const chartConfig = {
  minutes: {
    label: "Foco",
    colors: { light: ["var(--chart-1)"], dark: ["var(--chart-1)"] },
  },
} satisfies ChartConfig

export function FocusTrendChart({ data }: { data: Point[] }) {
  const hasData = data.some((p) => p.minutes > 0)

  if (!hasData) {
    return (
      <div className="flex h-[200px] items-center justify-center text-sm text-muted-foreground">
        Nenhuma sessão nesse período.
      </div>
    )
  }

  const tickIndexes = data.length > 1 ? [0, Math.floor((data.length - 1) / 2), data.length - 1] : [0]
  const ticks = tickIndexes.map((i) => data[i].day)

  return (
    <EvilBarChart data={data} config={chartConfig} className="h-[200px] w-full" barCategoryGap={data.length > 14 ? 1 : 6} barRadius={4}>
      <EvilBarChart.Grid vertical={false} />
      <EvilBarChart.XAxis dataKey="day" ticks={ticks} interval={0} tickFormatter={formatShortDate} fontSize={10} />
      <EvilBarChart.Tooltip
        hideIndicator
        labelFormatter={(value) => formatLongDate(String(value))}
        formatter={(value) => (
          <span className="font-medium text-foreground tabular-nums">{formatMinutes(value as number)}</span>
        )}
      />
      <EvilBarChart.Bar dataKey="minutes" variant="gradient" />
    </EvilBarChart>
  )
}
