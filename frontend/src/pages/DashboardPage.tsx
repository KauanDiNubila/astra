import { useMemo, useState } from "react"
import type { ReactNode } from "react"
import { keepPreviousData, useQuery } from "@tanstack/react-query"
import { ChevronLeft, ChevronRight } from "lucide-react"
import { motion, useReducedMotion } from "motion/react"
import {
  byCategoryQuery,
  dashboardQuery,
  githubInsightsQuery,
  heatmapQuery,
  invalidateGoals,
} from "@/lib/queryClient"
import { useGitHub } from "@/context/GitHubContext"
import { useStoredChoice } from "@/hooks/useStoredChoice"
import { usePomodoro } from "@/context/PomodoroContext"
import { formatMinutes } from "@/lib/format"
import { HEATMAP_PERIODS, heatmapRange, heatmapYears } from "@/lib/heatmapRange"
import type { HeatmapPeriod } from "@/lib/heatmapRange"
import { activeDayAverage, dayKey } from "@/lib/studyStats"
import { enterAt } from "@/lib/utils"
import { StatGridSkeleton } from "@/components/StatGridSkeleton"
import { Button } from "@/components/ui/button"
import { GitHubActivityCard } from "@/components/GitHubActivityCard"
import { Heatmap } from "@/components/Heatmap"
import { FocusTrendChart } from "@/components/FocusTrendChart"
import { EditGoalsModal } from "@/components/EditGoalsModal"
import { PillToggleButton } from "@/components/PillToggleButton"
import { CategoryBreakdown } from "@/components/dashboard/CategoryBreakdown"
import { DayHero } from "@/components/dashboard/DayHero"
import { StatStrip } from "@/components/dashboard/StatStrip"

const trendPeriods = [
  { key: 7, label: "7 dias" },
  { key: 30, label: "30 dias" },
  { key: 90, label: "90 dias" },
] as const

const heatmapPeriodLabels: Record<HeatmapPeriod, string> = {
  "30d": "Mês",
  "6m": "6 meses",
  "12m": "12 meses",
  year: "Ano",
}

const heatmapPeriods = HEATMAP_PERIODS.map((key) => ({ key, label: heatmapPeriodLabels[key] }))

const categoryPeriods = [
  { key: 1, label: "Hoje" },
  { key: 7, label: "7 dias" },
  { key: 30, label: "30 dias" },
  { key: 90, label: "90 dias" },
] as const

function lastNDays(n: number): string[] {
  const days: string[] = []
  const today = new Date()
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(today)
    d.setDate(today.getDate() - i)
    days.push(dayKey(d))
  }
  return days
}

export function DashboardPage() {
  const reducedMotion = useReducedMotion()
  const { categories } = usePomodoro()
  const { status: githubStatus } = useGitHub()
  const [trendPeriod, setTrendPeriod] = useStoredChoice("trend-period", trendPeriods.map((p) => p.key), 30)
  const [categoryPeriod, setCategoryPeriod] = useStoredChoice("category-period", categoryPeriods.map((p) => p.key), 30)
  const [heatmapPeriod, setHeatmapPeriod] = useStoredChoice("heatmap-period", HEATMAP_PERIODS, "12m")
  const [heatmapYear, setHeatmapYear] = useState(() => new Date().getFullYear())
  const [editGoalsOpen, setEditGoalsOpen] = useState(false)

  const dashboardResult = useQuery(dashboardQuery)
  const heatmapResult = useQuery(heatmapQuery)
  const githubResult = useQuery({ ...githubInsightsQuery, enabled: !!githubStatus?.connected })
  const categoryResult = useQuery({ ...byCategoryQuery(categoryPeriod), placeholderData: keepPreviousData })

  const data = dashboardResult.data ?? null
  const heatmap = useMemo(() => heatmapResult.data ?? [], [heatmapResult.data])
  const githubHeatmap = useMemo(
    () => (githubStatus?.connected ? (githubResult.data?.series ?? []) : []),
    [githubStatus?.connected, githubResult.data],
  )
  const categoryMinutes = useMemo(() => categoryResult.data ?? [], [categoryResult.data])
  const loading = dashboardResult.isPending || heatmapResult.isPending
  const error = (dashboardResult.isError && !dashboardResult.data) || (heatmapResult.isError && !heatmapResult.data)

  const currentYear = new Date().getFullYear()
  const heatmapYearOptions = useMemo(() => heatmapYears(heatmap, currentYear), [heatmap, currentYear])
  const selectedYear = heatmapYearOptions.includes(heatmapYear) ? heatmapYear : currentYear
  const range = useMemo(
    () => heatmapRange(heatmapPeriod, selectedYear, new Date()),
    [heatmapPeriod, selectedYear],
  )

  const trendData = useMemo(() => {
    const byDay = new Map(heatmap.map((d) => [d.day, d.minutes]))
    return lastNDays(trendPeriod).map((day) => ({ day, minutes: byDay.get(day) ?? 0 }))
  }, [heatmap, trendPeriod])

  const categoryData = useMemo(() => {
    const minutesByCategory = new Map(categoryMinutes.map((c) => [c.categoryId, c.minutes]))
    return categories.map((c) => ({
      categoryId: c.id,
      name: c.name,
      minutes: minutesByCategory.get(c.id) ?? 0,
      color: c.color,
    }))
  }, [categoryMinutes, categories])

  const trendTotal = trendData.reduce((sum, d) => sum + d.minutes, 0)
  const categoryTotal = categoryData.reduce((sum, c) => sum + c.minutes, 0)
  const monthStart = lastNDays(30)[0]
  const monthAverage = activeDayAverage(heatmap.filter((d) => d.day >= monthStart))

  if (loading) {
    return <StatGridSkeleton />
  }

  if (error || !data) {
    return <p className="text-destructive">Não foi possível carregar o dashboard.</p>
  }

  const dailyGoal = data.goals.find((g) => g.type === "DAILY")
  const weeklyGoal = data.goals.find((g) => g.type === "WEEKLY")

  return (
    <div className="flex flex-col gap-6">
      <DayHero todayMinutes={data.todayMinutes} goals={data.goals} onEditGoals={() => setEditGoalsOpen(true)} />

      <div className="mt-4">
        <StatStrip
          weekMinutes={data.weekMinutes}
          previousWeekMinutes={data.previousWeekMinutes}
          totalMinutes={data.totalMinutes}
          dailyAverage={monthAverage}
          streak={data.currentStreak}
          bestStreak={data.longestStreak}
        />
      </div>

      <Panel
        title="Atividade"
        summary={range.summary}
        delay={0.32}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {heatmapPeriod === "year" && (
              <YearStepper years={heatmapYearOptions} value={selectedYear} onChange={setHeatmapYear} />
            )}
            <PeriodToggle
              periods={heatmapPeriods}
              value={heatmapPeriod}
              onChange={setHeatmapPeriod}
              layoutId="heatmap-period-pill"
            />
          </div>
        }
      >
        <Heatmap data={heatmap} githubData={githubHeatmap} range={range} />
      </Panel>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel
          title="Tempo de foco"
          delay={0.42}
          summary={trendTotal > 0 ? `${formatMinutes(trendTotal)} · média de ${formatMinutes(activeDayAverage(trendData))} por dia estudado` : undefined}
          actions={
            <PeriodToggle
              periods={trendPeriods}
              value={trendPeriod}
              onChange={setTrendPeriod}
              layoutId="trend-period-pill"
            />
          }
        >
          <FocusTrendChart key={trendPeriod} data={trendData} />
        </Panel>

        <Panel
          title="Por categoria"
          delay={0.5}
          summary={categoryTotal > 0 ? `${formatMinutes(categoryTotal)} no período` : undefined}
          actions={
            <PeriodToggle
              periods={categoryPeriods}
              value={categoryPeriod}
              onChange={setCategoryPeriod}
              layoutId="category-period-pill"
            />
          }
        >
          <CategoryBreakdown data={categoryData} />
        </Panel>
      </div>

      <motion.div {...enterAt(0.58, reducedMotion)}>
        <GitHubActivityCard />
      </motion.div>

      <EditGoalsModal
        open={editGoalsOpen}
        onClose={() => setEditGoalsOpen(false)}
        dailyTarget={dailyGoal?.targetHours ?? 0}
        weeklyTarget={weeklyGoal?.targetHours ?? 0}
        onSaved={invalidateGoals}
      />
    </div>
  )
}

function Panel({
  title,
  summary,
  actions,
  delay,
  children,
}: {
  title: string
  summary?: string
  actions?: ReactNode
  delay: number
  children: ReactNode
}) {
  const reducedMotion = useReducedMotion()
  return (
    <motion.section {...enterAt(delay, reducedMotion)} className="flex min-w-0 flex-col gap-5 rounded-2xl border p-5 sm:p-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="text-sm font-medium">{title}</h2>
          {summary && <p className="mt-0.5 text-xs text-muted-foreground tabular-nums">{summary}</p>}
        </div>
        {actions}
      </div>
      {children}
    </motion.section>
  )
}

function PeriodToggle<T extends number | string>({
  periods,
  value,
  onChange,
  layoutId,
}: {
  periods: readonly { key: T; label: string }[]
  value: T
  onChange: (value: T) => void
  layoutId: string
}) {
  return (
    <div className="flex w-fit gap-1 rounded-md border bg-muted/30 p-1">
      {periods.map((p) => (
        <PillToggleButton
          key={p.key}
          active={value === p.key}
          layoutId={layoutId}
          onClick={() => onChange(p.key)}
          className="h-7 px-2 max-sm:h-9 max-sm:px-3"
        >
          {p.label}
        </PillToggleButton>
      ))}
    </div>
  )
}

function YearStepper({ years, value, onChange }: { years: number[]; value: number; onChange: (year: number) => void }) {
  const index = years.indexOf(value)
  return (
    <div className="flex w-fit items-center gap-1 rounded-md border bg-muted/30 p-1">
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        aria-label="Ano anterior"
        disabled={index <= 0}
        onClick={() => onChange(years[index - 1])}
      >
        <ChevronLeft />
      </Button>
      <span className="min-w-10 text-center text-xs font-medium tabular-nums">{value}</span>
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        aria-label="Próximo ano"
        disabled={index >= years.length - 1}
        onClick={() => onChange(years[index + 1])}
      >
        <ChevronRight />
      </Button>
    </div>
  )
}
