import { useState } from 'react'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { ChartTooltipBox } from '@/components/charts/ChartTooltip'
import { EmptyState, ErrorState } from '@/components/common/States'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useSchoolComparison } from '../hooks/useAnalytics'
import type { AnalyticsFilters, SchoolComparisonRow } from '../types'

const METRICS = {
  attendanceRate: 'Attendance',
  avgExamScore: 'Exam score',
  courseCompletionRate: 'Completion',
} satisfies Partial<Record<keyof SchoolComparisonRow, string>>

type MetricKey = keyof typeof METRICS

export function SchoolComparisonCard({ filters }: { filters: AnalyticsFilters }) {
  const [metric, setMetric] = useState<MetricKey>('attendanceRate')
  const { data, isPending, isError, error, refetch } = useSchoolComparison(filters)
  const sorted = data ? [...data].sort((a, b) => b[metric] - a[metric]) : []

  return (
    <Card>
      <CardHeader className="flex-row flex-wrap items-start justify-between gap-3">
        <div>
          <CardTitle>School-wise comparison</CardTitle>
          <CardDescription>Top 10 schools by {METRICS[metric].toLowerCase()} (%)</CardDescription>
        </div>
        <Tabs value={metric} onValueChange={(v) => setMetric(v as MetricKey)}>
          <TabsList aria-label="Comparison metric">
            {(Object.keys(METRICS) as MetricKey[]).map((key) => (
              <TabsTrigger key={key} value={key} className="px-2.5 text-xs">
                {METRICS[key]}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      </CardHeader>
      <CardContent>
        {isPending ? (
          <Skeleton className="h-80 w-full" />
        ) : isError ? (
          <ErrorState error={error} onRetry={() => refetch()} />
        ) : sorted.length === 0 ? (
          <EmptyState title="No schools to compare yet" />
        ) : (
          <div style={{ height: Math.max(sorted.length * 34 + 24, 160) }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={sorted} layout="vertical" margin={{ top: 0, right: 16, left: 0, bottom: 0 }} barCategoryGap={8}>
                <CartesianGrid horizontal={false} stroke="var(--border)" />
                <XAxis
                  type="number"
                  domain={[0, 100]}
                  tickLine={false}
                  axisLine={false}
                  tick={{ fill: 'var(--muted-foreground)', fontSize: 12 }}
                  tickFormatter={(v: number) => `${v}%`}
                />
                <YAxis
                  type="category"
                  dataKey="schoolName"
                  width={150}
                  tickLine={false}
                  axisLine={false}
                  tick={{ fill: 'var(--foreground)', fontSize: 12 }}
                />
                <Tooltip
                  cursor={{ fill: 'var(--muted)' }}
                  content={({ active, payload }) => {
                    const row = payload?.[0]?.payload as SchoolComparisonRow | undefined
                    return active && row ? (
                      <ChartTooltipBox title={row.schoolName} label={METRICS[metric]} value={`${row[metric].toFixed(1)}%`} />
                    ) : null
                  }}
                />
                <Bar dataKey={metric} fill="var(--chart-1)" radius={[0, 4, 4, 0]} maxBarSize={18} isAnimationActive={false} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
