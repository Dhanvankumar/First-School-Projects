import { useIsFetching } from '@tanstack/react-query'
import { RefreshCw } from 'lucide-react'
import { useQueryClient } from '@tanstack/react-query'
import { DateRangeFilter } from '@/components/common/DateRangeFilter'
import { ErrorBoundary } from '@/components/common/ErrorBoundary'
import { PageHeader } from '@/components/common/PageHeader'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { useAuthStore } from '@/store/authStore'
import { ActivityTimeline } from '../components/ActivityTimeline'
import { KpiGrid } from '../components/KpiGrid'
import { SchoolComparisonCard } from '../components/SchoolComparisonCard'
import { TrendChartCard } from '../components/TrendChartCard'
import { analyticsKeys, useAnalyticsFilters, useSchoolOptions } from '../hooks/useAnalytics'

const ALL = '__all__'

export function SuperAdminDashboardPage() {
  const firstName = useAuthStore((s) => s.user?.fullName.split(' ')[0])
  const { filters, preset, setPreset, setCustomRange, setSchool, isPending } = useAnalyticsFilters()
  const schools = useSchoolOptions()
  const queryClient = useQueryClient()
  const fetching = useIsFetching({ queryKey: analyticsKeys.all }) > 0

  return (
    <div className="grid gap-6">
      <PageHeader
        title={`Welcome back${firstName ? `, ${firstName}` : ''}`}
        description="Live overview of every school in the network."
        actions={
          <>
            <Select value={filters.schoolId ?? ALL} onValueChange={(v) => setSchool(v === ALL ? null : v)}>
              <SelectTrigger className="w-52" aria-label="School">
                <SelectValue placeholder="All schools" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL}>All schools</SelectItem>
                {schools.data?.map((s) => (
                  <SelectItem key={s.id} value={s.id}>
                    {s.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <DateRangeFilter
              preset={preset}
              range={filters}
              onPresetChange={setPreset}
              onCustomRange={setCustomRange}
            />
            <Button
              variant="outline"
              size="icon"
              aria-label="Refresh dashboard"
              onClick={() => queryClient.invalidateQueries({ queryKey: analyticsKeys.all })}
            >
              <RefreshCw className={fetching || isPending ? 'animate-spin' : undefined} />
            </Button>
          </>
        }
      />

      <ErrorBoundary>
        <KpiGrid filters={filters} />
      </ErrorBoundary>

      <div className="grid items-start gap-6 lg:grid-cols-3">
        <ErrorBoundary>
          <TrendChartCard filters={filters} />
        </ErrorBoundary>
        <ErrorBoundary>
          <ActivityTimeline schoolId={filters.schoolId} />
        </ErrorBoundary>
      </div>

      {!filters.schoolId && (
        <ErrorBoundary>
          <SchoolComparisonCard filters={filters} />
        </ErrorBoundary>
      )}
    </div>
  )
}
