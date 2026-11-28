import { BarChart3 } from 'lucide-react'
import { PageHeader } from '@/components/common/PageHeader'
import { StatCard, StatCardSkeleton } from '@/components/common/StatCard'
import { EmptyState, ErrorState } from '@/components/common/States'
import { Card } from '@/components/ui/card'
import { formatCurrency, formatNumber, formatPercent } from '@/utils/format'
import { useMyDashboardSummary } from '../hooks/useAnalytics'
import type { DashboardSummary } from '../types'

const formatters: Record<DashboardSummary['cards'][number]['format'], (v: number) => string> = {
  number: formatNumber,
  percent: (v) => formatPercent(v),
  currency: formatCurrency,
  hours: (v) => `${formatNumber(Math.round(v))} h`,
}

/**
 * Dashboard for School Admin, Teacher, Student and Parent. The backend scopes
 * /dashboard/summary to the caller (their school, classes, or child) and decides
 * which cards to return, so this page stays generic. Richer widgets per role
 * arrive with their feature phases.
 */
export function RoleDashboardPage() {
  const { data, isPending, isError, error, refetch } = useMyDashboardSummary()

  return (
    <div className="grid gap-6">
      <PageHeader title={data?.title ?? 'Dashboard'} description={data?.subtitle ?? undefined} />
      {isPending ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }, (_, i) => (
            <StatCardSkeleton key={i} />
          ))}
        </div>
      ) : isError ? (
        <Card>
          <ErrorState error={error} onRetry={() => refetch()} />
        </Card>
      ) : data.cards.length === 0 ? (
        <Card>
          <EmptyState icon={BarChart3} title="Nothing to show yet" description="Your summary appears here once there is activity." />
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {data.cards.map((card) => (
            <StatCard
              key={card.key}
              label={card.label}
              icon={BarChart3}
              value={formatters[card.format](card.value)}
              current={card.value}
              previous={card.previous}
            />
          ))}
        </div>
      )}
    </div>
  )
}
