import { EvilBarChart } from "@/components/evilcharts/charts/recharts-bar-chart"
import type { ChartConfig } from "@/components/evilcharts/ui/recharts-chart"
import type { BucketUnit, ChartBucket } from "@/lib/githubSeries"

const MONTHS = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"]

function shortDate(dayKey: string) {
  const [, month, day] = dayKey.split("-")
  return `${day}/${month}`
}

function axisLabel(bucket: ChartBucket, unit: BucketUnit, currentYear: string) {
  if (unit !== "month") return shortDate(bucket.from)
  const [year, month] = bucket.to.split("-")
  const name = MONTHS[Number(month) - 1]
  return year === currentYear ? name : `${name}/${year.slice(2)}`
}

function tooltipLabel(bucket: ChartBucket, unit: BucketUnit) {
  if (unit === "day" || bucket.from === bucket.to) return shortDate(bucket.from)
  return `${shortDate(bucket.from)} – ${shortDate(bucket.to)}`
}

const chartConfig = {
  count: {
    label: "Atividade",
    colors: { light: ["var(--chart-1)"], dark: ["var(--chart-1)"] },
  },
} satisfies ChartConfig

export function GitHubCommitChart({ buckets, unit }: { buckets: ChartBucket[]; unit: BucketUnit }) {
  const currentYear = buckets.at(-1)?.to.slice(0, 4) ?? ""
  const data = buckets.map((bucket) => ({
    ...bucket,
    label: axisLabel(bucket, unit, currentYear),
    tooltip: tooltipLabel(bucket, unit),
  }))
  const hasData = data.some((p) => p.count > 0)

  if (!hasData) {
    return (
      <div className="flex h-[220px] items-center justify-center text-sm text-muted-foreground">
        Sem atividade nesse período.
      </div>
    )
  }

  const dense = unit === "day" && data.length > 14

  return (
    <EvilBarChart data={data} config={chartConfig} className="h-[220px] w-full" barCategoryGap={dense ? 1 : 6} barRadius={4}>
      <EvilBarChart.Grid vertical={false} />
      <EvilBarChart.XAxis dataKey="label" interval={dense ? "preserveStartEnd" : 0} minTickGap={18} tickMargin={10} fontSize={11} />
      <EvilBarChart.Tooltip
        hideIndicator
        labelFormatter={(_, payload) => payload?.[0]?.payload.tooltip}
        formatter={(value) => (
          <span className="font-medium text-foreground tabular-nums">
            {value as number} {(value as number) === 1 ? "contribuição" : "contribuições"}
          </span>
        )}
      />
      <EvilBarChart.Bar dataKey="count" variant="gradient" barProps={{ maxBarSize: 10 }} />
    </EvilBarChart>
  )
}
