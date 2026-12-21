export function dayKey(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, "0")
  const day = String(date.getDate()).padStart(2, "0")
  return `${year}-${month}-${day}`
}

export function formatDays(n: number) {
  return n === 1 ? "1 dia" : `${n} dias`
}

export function activeDayAverage(days: { minutes: number }[]) {
  const active = days.filter((d) => d.minutes > 0)
  return active.length ? Math.round(active.reduce((sum, d) => sum + d.minutes, 0) / active.length) : 0
}
