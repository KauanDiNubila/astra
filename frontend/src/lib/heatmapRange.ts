import { dayKey } from "./studyStats.ts"

export type HeatmapPeriod = "30d" | "6m" | "12m" | "year"

export const HEATMAP_PERIODS: readonly HeatmapPeriod[] = ["30d", "6m", "12m", "year"]

export type HeatmapRange = {
  gridStart: Date
  firstKey: string
  lastKey: string
  visibleLastKey: string
  summary: string
  countLabel: string
  layout: "columns" | "rows"
}

const ROLLING_WEEKS = { "12m": 52, "6m": 26 } as const
const MONTH_DAYS = 30

export function heatmapRange(period: HeatmapPeriod, year: number, today: Date): HeatmapRange {
  const todayKey = dayKey(today)
  if (period === "year") {
    const gridStart = new Date(year, 0, 1)
    const firstKey = dayKey(gridStart)
    gridStart.setDate(gridStart.getDate() - gridStart.getDay())
    const lastKey = `${year}-12-31`
    return {
      gridStart,
      firstKey,
      lastKey,
      visibleLastKey: lastKey < todayKey ? lastKey : todayKey,
      summary: String(year),
      countLabel: `em ${year}`,
      layout: "columns",
    }
  }
  if (period === "30d") {
    const first = new Date(today)
    first.setDate(today.getDate() - (MONTH_DAYS - 1))
    const gridStart = new Date(first)
    gridStart.setDate(first.getDate() - first.getDay())
    return {
      gridStart,
      firstKey: dayKey(first),
      lastKey: todayKey,
      visibleLastKey: todayKey,
      summary: "Últimos 30 dias",
      countLabel: "nos últimos 30 dias",
      layout: "rows",
    }
  }
  const gridStart = new Date(today)
  gridStart.setDate(today.getDate() - 7 * ROLLING_WEEKS[period] - today.getDay())
  return {
    gridStart,
    firstKey: dayKey(gridStart),
    lastKey: todayKey,
    visibleLastKey: todayKey,
    summary: period === "12m" ? "Último ano" : "Últimos 6 meses",
    countLabel: period === "12m" ? "no último ano" : "nos últimos 6 meses",
    layout: "columns",
  }
}

export function heatmapYears(days: { day: string; minutes: number }[], currentYear: number): number[] {
  const first = days.reduce((min, d) => (d.minutes > 0 ? Math.min(min, Number(d.day.slice(0, 4))) : min), currentYear)
  return Array.from({ length: currentYear - first + 1 }, (_, i) => first + i)
}
