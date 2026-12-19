import type { DailyMinutes, GitHubDailyPoint } from "./types.ts"
import type { HeatmapRange } from "./heatmapRange.ts"
import { dayKey } from "./studyStats.ts"

export type Cell = { key: string; minutes: number; githubActivity: number; hidden: boolean }

function monthLabel(date: Date) {
  const label = date.toLocaleDateString("pt-BR", { month: "short" }).replace(".", "")
  return label.charAt(0).toUpperCase() + label.slice(1)
}

export function buildWeeks(data: DailyMinutes[], githubData: GitHubDailyPoint[] | undefined, range: HeatmapRange) {
  const byDay = new Map(data.map((d) => [d.day, d.minutes]))
  const githubByDay = new Map((githubData ?? []).map((d) => [d.date, d.contributionCount]))
  const cursor = new Date(range.gridStart)

  const weeks: Cell[][] = []
  const months: { index: number; label: string }[] = []
  while (dayKey(cursor) <= range.lastKey) {
    const week: Cell[] = []
    for (let i = 0; i < 7; i++) {
      const key = dayKey(cursor)
      const hidden = key < range.firstKey || key > range.visibleLastKey
      if (!hidden && cursor.getDate() === 1) {
        const last = months[months.length - 1]
        if (!last || weeks.length - last.index >= 3) months.push({ index: weeks.length, label: monthLabel(cursor) })
      }
      week.push({
        key,
        minutes: hidden ? 0 : (byDay.get(key) ?? 0),
        githubActivity: hidden ? 0 : (githubByDay.get(key) ?? 0),
        hidden,
      })
      cursor.setDate(cursor.getDate() + 1)
    }
    weeks.push(week)
  }
  return { weeks, months }
}
