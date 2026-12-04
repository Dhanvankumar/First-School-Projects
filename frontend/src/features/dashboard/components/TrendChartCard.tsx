import { useState } from 'react'
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { ChartTooltipBox } from '@/components/charts/ChartTooltip'
import { EmptyState, ErrorState } from '@/components/common/States'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { formatDay, formatNumber, formatShortDay } from '@/utils/format'
import { usePlatformTrends } from '../hooks/useAnalytics'
import type { AnalyticsFilters, TrendPoint } from '../types'

const METRICS = {
  activeUsers: { label: 'Active users', format: (v: number) => formatNumber(v) },
  attendanceRate: { label: 'Attendance', format: (v: number) => `${v.toFixed(1)}%` },
  videoWatchHours: { label: 'Video hours', format: (v: number) => formatNumber(Math.round(v)) },
  assignmentsSubmitted: { label: 'Submissions', format: (v: number) => formatNumber(v) },
} satisfies Record<keyof Omit<TrendPoint, 'date'>, { label: string; format: (v: number) => string }>

type MetricKey = keyof typeof METRICS

/** One metric at a time on a single axis — tabs switch the measure. */
export function TrendChartCard({ filters }: { filters: AnalyticsFilters }) {
  const [metric, setMetric] = useState<MetricKey>('activeUsers')
  const { data, isPending, isError, error, refetch, isFetching } = usePlatformTrends(filters)
  const spec = METRICS[metric]

  return (
    <Card className="lg:col-span-2">
      <CardHeader className="flex-row flex-wrap items-start justify-between gap-3">
        <div>
          <CardTitle>Engagement trend</CardTitle>
          <CardDescription>Daily {spec.label.toLowerCase()} across the selected period</CardDescription>
        </div>
        <Tabs value={metric} onValueChange={(v) => setMetric(v as MetricKey)}>
          <TabsList aria-label="Trend metric">
            {(Object.keys(METRICS) as MetricKey[]).map((key) => (
              <TabsTrigger key={key} value={key} className="px-2.5 text-xs">
                {METRICS[key].label}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      </CardHeader>
      <CardContent className={isFetching && !isPending ? 'opacity-70 transition-opacity' : undefined}>
        {isPending ? (
          <Skeleton className="h-72 w-full" />
        ) : isError ? (
          <ErrorState error={error} onRetry={() => refetch()} />
        ) : data.length === 0 ? (
          <EmptyState title="No activity in this period" description="Try a longer date range." />
        ) : (
          <div className="h-72" role="img" aria-label={`${spec.label} per day`}>
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                <defs>
                  <linearGradient id="trendFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--chart-1)" stopOpacity={0.22} />
                    <stop offset="100%" stopColor="var(--chart-1)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid vertical={false} stroke="var(--border)" />
                <XAxis
                  dataKey="date"
                  tickFormatter={formatShortDay}
                  tickLine={false}
                  axisLine={false}
                  minTickGap={24}
                  tick={{ fill: 'var(--muted-foreground)', fontSize: 12 }}
                />
                <YAxis
                  tickLine={false}
                  axisLine={false}
                  width={56}
                  tickFormatter={(v: number) => spec.format(v)}
                  tick={{ fill: 'var(--muted-foreground)', fontSize: 12 }}
                />
                <Tooltip
                  cursor={{ stroke: 'var(--muted-foreground)', strokeDasharray: '3 3' }}
                  content={({ active, payload, label }) =>
                    active && payload?.[0] ? (
                      <ChartTooltipBox
                        title={formatDay(String(label))}
                        label={spec.label}
                        value={spec.format(Number(payload[0].value))}
                      />
                    ) : null
                  }
                />
                <Area
                  type="monotone"
                  dataKey={metric}
                  stroke="var(--chart-1)"
                  strokeWidth={2}
                  fill="url(#trendFill)"
                  activeDot={{ r: 4, strokeWidth: 2, stroke: 'var(--card)' }}
                  isAnimationActive={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
