import { HEATMAP_PERIODS } from "./heatmapRange.ts"
import type { HeatmapPeriod } from "./heatmapRange.ts"

const storageKey = (userId: string) => `astra:heatmap-period:${userId}`

export function loadHeatmapPeriod(userId: string | undefined): HeatmapPeriod {
  if (!userId) return "12m"
  try {
    const stored = localStorage.getItem(storageKey(userId))
    return HEATMAP_PERIODS.find((period) => period === stored) ?? "12m"
  } catch {
    return "12m"
  }
}

export function saveHeatmapPeriod(userId: string | undefined, period: HeatmapPeriod) {
  if (!userId) return
  try {
    localStorage.setItem(storageKey(userId), period)
  } catch {
    // storage indisponível não deve quebrar o dashboard
  }
}
