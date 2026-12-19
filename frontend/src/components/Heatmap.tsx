import { memo, useEffect, useMemo, useRef, useState } from "react"
import type { MouseEvent } from "react"
import type { DailyMinutes, GitHubDailyPoint } from "@/lib/types"
import { formatMinutes } from "@/lib/format"
import type { HeatmapRange } from "@/lib/heatmapRange"
import { buildWeeks } from "@/lib/heatmapWeeks"
import type { Cell } from "@/lib/heatmapWeeks"
import { cn } from "@/lib/utils"

const LEVELS = [
  "bg-muted",
  "bg-emerald-200 dark:bg-emerald-900",
  "bg-emerald-300 dark:bg-emerald-700",
  "bg-emerald-500 dark:bg-emerald-600",
  "bg-emerald-600 dark:bg-emerald-400",
]

function levelClass(minutes: number): string {
  if (minutes <= 0) return LEVELS[0]
  if (minutes < 30) return LEVELS[1]
  if (minutes < 60) return LEVELS[2]
  if (minutes < 120) return LEVELS[3]
  return LEVELS[4]
}

function formatDayLabel(key: string): string {
  const [year, month, day] = key.split("-").map(Number)
  return new Date(year, month - 1, day).toLocaleDateString("pt-BR", {
    weekday: "short",
    day: "numeric",
    month: "long",
  })
}

const FULL_YEAR_WEEKS = 53
const MIN_GRID_WIDTH = 640
const WAVE_MS = 320

type Hover = { cell: Cell; left: number; top: number }

const HeatmapGrid = memo(function HeatmapGrid({ weeks, intro }: { weeks: Cell[][]; intro: boolean }) {
  const waveStep = WAVE_MS / weeks.length
  return (
    <div className="grid gap-[3px]" style={{ gridTemplateColumns: `repeat(${weeks.length}, minmax(0, 1fr))` }}>
      {weeks.map((week, index) => (
        <div key={index} className="flex flex-col gap-[3px]">
          {week.map((cell, row) =>
            cell.hidden ? (
              <div key={cell.key} className="aspect-square w-full" />
            ) : (
              <div
                key={cell.key}
                data-week={index}
                data-row={row}
                style={{ animationDelay: `${intro ? 450 + index * 9 : index * waveStep}ms`, animationFillMode: "backwards" }}
                className={cn(
                  "aspect-square w-full rounded-full animate-in fade-in duration-500 ease-out motion-reduce:animate-none",
                  levelClass(cell.minutes),
                )}
              />
            ),
          )}
        </div>
      ))}
    </div>
  )
})

export function Heatmap({
  data,
  githubData,
  range,
}: {
  data: DailyMinutes[]
  githubData?: GitHubDailyPoint[]
  range: HeatmapRange
}) {
  const wrapperRef = useRef<HTMLDivElement>(null)
  const scrollRef = useRef<HTMLDivElement>(null)
  const [hover, setHover] = useState<Hover | null>(null)
  const [visible, setVisible] = useState(false)
  const [previousRange, setPreviousRange] = useState(range)
  const [intro, setIntro] = useState(true)
  if (previousRange !== range) {
    setPreviousRange(range)
    setIntro(false)
    setVisible(false)
  }

  const { weeks, months } = useMemo(() => buildWeeks(data, githubData, range), [data, githubData, range])
  const lastVisibleWeek = weeks.findLastIndex((week) => week.some((cell) => !cell.hidden))
  const weekCount = weeks.length

  useEffect(() => {
    const el = scrollRef.current
    if (el) el.scrollLeft = Math.max(0, ((lastVisibleWeek + 1) / weekCount) * el.scrollWidth - el.clientWidth)
  }, [lastVisibleWeek, weekCount])

  const activeDays = useMemo(() => weeks.flat().filter((c) => c.minutes > 0).length, [weeks])
  const widthRatio = Math.min(1, weekCount / FULL_YEAR_WEEKS)
  const columns = { gridTemplateColumns: `repeat(${weeks.length}, minmax(0, 1fr))` }

  function handleMove(event: MouseEvent<HTMLDivElement>) {
    const target = (event.target as HTMLElement).closest<HTMLElement>("[data-week]")
    if (!target || !wrapperRef.current) {
      setVisible(false)
      return
    }
    const cell = weeks[Number(target.dataset.week)]?.[Number(target.dataset.row)]
    if (!cell) return
    const cellRect = target.getBoundingClientRect()
    const wrapperRect = wrapperRef.current.getBoundingClientRect()
    const left = Math.min(
      Math.max(cellRect.left - wrapperRect.left + cellRect.width / 2, 80),
      wrapperRect.width - 80,
    )
    setHover({ cell, left, top: cellRect.top - wrapperRect.top })
    setVisible(true)
  }

  return (
    <div className="flex flex-col gap-3">
      <div ref={wrapperRef} className="relative">
        <div ref={scrollRef} className="overflow-x-auto" onMouseMove={handleMove} onMouseLeave={() => setVisible(false)}>
          <div
            className="flex flex-col gap-1.5 p-0.5"
            style={{
              width: `${widthRatio * 100}%`,
              minWidth: `${widthRatio * MIN_GRID_WIDTH}px`,
            }}
          >
            <div className="grid text-[10px] text-muted-foreground" style={columns}>
              {months.map((m) => (
                <span key={m.index} style={{ gridColumnStart: m.index + 1, gridRowStart: 1 }} className="col-span-3 whitespace-nowrap">
                  {m.label}
                </span>
              ))}
            </div>
            <HeatmapGrid key={`${range.firstKey}|${range.lastKey}`} weeks={weeks} intro={intro} />
          </div>
        </div>
        {hover && (
          <div
            role="tooltip"
            className={cn(
              "pointer-events-none absolute z-20 min-w-36 -translate-x-1/2 -translate-y-full rounded-lg border border-border/50 bg-background px-2.5 py-1.5 text-xs shadow-xl transition-[opacity,transform] duration-150",
              visible ? "opacity-100" : "opacity-0",
            )}
            style={{ left: hover.left, top: hover.top - 6 }}
          >
            <div className="grid gap-1">
              <span className="font-medium text-foreground">{formatDayLabel(hover.cell.key)}</span>
              <div className="flex items-center justify-between gap-4">
                <span className="text-muted-foreground">estudo</span>
                <span className="font-medium text-foreground tabular-nums">
                  {hover.cell.minutes > 0 ? formatMinutes(hover.cell.minutes) : "0 min"}
                </span>
              </div>
              {hover.cell.githubActivity > 0 && (
                <div className="flex items-center justify-between gap-4">
                  <span className="text-muted-foreground">GitHub</span>
                  <span className="font-medium text-foreground tabular-nums">{hover.cell.githubActivity}</span>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-muted-foreground">
        <span>
          <span className="font-medium text-foreground tabular-nums">{activeDays}</span> dias com estudo {range.countLabel}
        </span>
        <span className="flex items-center gap-1.5">
          Menos
          {LEVELS.map((level) => (
            <span key={level} className={cn("size-2.5 rounded-full", level)} />
          ))}
          Mais
        </span>
      </div>
    </div>
  )
}
