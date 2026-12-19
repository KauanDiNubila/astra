import assert from "node:assert/strict"
import { heatmapRange, heatmapYears } from "../src/lib/heatmapRange.ts"

const today = new Date(2027, 0, 2, 15, 30)

{
  const range = heatmapRange("12m", 2027, today)
  assert.equal(range.lastKey, "2027-01-02")
  assert.equal(range.visibleLastKey, "2027-01-02")
  assert.equal(range.gridStart.getDay(), 0)
  assert.equal(range.firstKey, "2025-12-28")
  assert.equal(range.summary, "Último ano")
}

{
  const range = heatmapRange("6m", 2027, today)
  assert.equal(range.firstKey, "2026-06-28")
  assert.equal(range.countLabel, "nos últimos 6 meses")
}

{
  const range = heatmapRange("30d", 2027, today)
  assert.equal(range.firstKey, "2026-12-04")
  assert.equal(range.lastKey, "2027-01-02")
  assert.equal(range.layout, "rows")
  assert.equal(range.gridStart.getDay(), 0)
  assert.equal(range.gridStart.getDate(), 29)
  assert.equal(range.countLabel, "nos últimos 30 dias")
  assert.equal(heatmapRange("12m", 2027, today).layout, "columns")
}

{
  const range = heatmapRange("year", 2026, today)
  assert.equal(range.firstKey, "2026-01-01")
  assert.equal(range.lastKey, "2026-12-31")
  assert.equal(range.visibleLastKey, "2026-12-31")
  assert.equal(range.gridStart.getDay(), 0)
  assert.equal(range.gridStart.getFullYear(), 2025)
  assert.equal(range.countLabel, "em 2026")
}

{
  const range = heatmapRange("year", 2027, today)
  assert.equal(range.visibleLastKey, "2027-01-02")
  assert.equal(range.lastKey, "2027-12-31")
}

{
  const days = [
    { day: "2025-03-10", minutes: 25 },
    { day: "2024-12-31", minutes: 0 },
    { day: "2026-05-01", minutes: 40 },
  ]
  assert.deepEqual(heatmapYears(days, 2027), [2025, 2026, 2027])
  assert.deepEqual(heatmapYears([], 2027), [2027])
}
