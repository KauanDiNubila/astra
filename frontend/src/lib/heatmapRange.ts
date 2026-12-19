import { dayKey } from "./studyStats.ts"

export const HEATMAP_PERIODS = ["30d", "6m", "12m", "year"] as const

export type HeatmapPeriod = (typeof HEATMAP_PERIODS)[number]

export type HeatmapRange = {
  gridStart: Date
  firstKey: string
  lastKey: string
  visibleLastKey: string
  summary: string
  countLabel: string
}

function addDays(date: Date, days: number) {
  const result = new Date(date)
  result.setDate(result.getDate() + days)
  return result
}

const sundayOnOrBefore = (date: Date) => addDays(date, -date.getDay())

const ROLLING = {
  "30d": {
    start: (today: Date) => addDays(today, -29),
    summary: "Últimos 30 dias",
    countLabel: "nos últimos 30 dias",
  },
  "6m": {
    start: (today: Date) => addDays(sundayOnOrBefore(today), -7 * 26),
    summary: "Últimos 6 meses",
    countLabel: "nos últimos 6 meses",
  },
  "12m": {
    start: (today: Date) => addDays(sundayOnOrBefore(today), -7 * 52),
    summary: "Último ano",
    countLabel: "no último ano",
  },
}

export function heatmapRange(period: HeatmapPeriod, year: number, today: Date): HeatmapRange {
  const todayKey = dayKey(today)
  if (period === "year") {
    const first = new Date(year, 0, 1)
    const lastKey = `${year}-12-31`
    return {
      gridStart: sundayOnOrBefore(first),
      firstKey: dayKey(first),
      lastKey,
      visibleLastKey: lastKey < todayKey ? lastKey : todayKey,
      summary: String(year),
      countLabel: `em ${year}`,
    }
  }
  const { start, summary, countLabel } = ROLLING[period]
  const first = start(today)
  return {
    gridStart: sundayOnOrBefore(first),
    firstKey: dayKey(first),
    lastKey: todayKey,
    visibleLastKey: todayKey,
    summary,
    countLabel,
  }
}

export function heatmapYears(days: { day: string; minutes: number }[], currentYear: number): number[] {
  const first = days.reduce((min, d) => (d.minutes > 0 ? Math.min(min, Number(d.day.slice(0, 4))) : min), currentYear)
  return Array.from({ length: currentYear - first + 1 }, (_, i) => first + i)
}
