import {
  BookCheck,
  Building2,
  CalendarCheck,
  ClipboardCheck,
  GraduationCap,
  PlayCircle,
  Trophy,
  UserCheck,
  Users,
} from 'lucide-react'
import { StatCard, StatCardSkeleton } from '@/components/common/StatCard'
import { ErrorState } from '@/components/common/States'
import { Card } from '@/components/ui/card'
import { formatCompact, formatNumber, formatPercent } from '@/utils/format'
import { usePlatformOverview } from '../hooks/useAnalytics'
import type { AnalyticsFilters } from '../types'

export function KpiGrid({ filters }: { filters: AnalyticsFilters }) {
  const { data, isPending, isError, error, refetch } = usePlatformOverview(filters)

  if (isPending) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 9 }, (_, i) => (
          <StatCardSkeleton key={i} />
        ))}
      </div>
    )
  }

  if (isError) {
    return (
      <Card>
        <ErrorState title="Could not load platform metrics" error={error} onRetry={() => refetch()} />
      </Card>
    )
  }

  const m = data
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      <StatCard
        label="Registered schools"
        icon={Building2}
        value={formatNumber(m.totalSchools.value)}
        hint={`${formatNumber(m.activeSchools.value)} active · ${formatNumber(m.inactiveSchools.value)} inactive`}
      />
      <StatCard label="Students" icon={GraduationCap} value={formatNumber(m.totalStudents.value)} current={m.totalStudents.value} previous={m.totalStudents.previous} />
      <StatCard label="Teachers" icon={Users} value={formatNumber(m.totalTeachers.value)} current={m.totalTeachers.value} previous={m.totalTeachers.previous} />
      <StatCard label="Daily active users" icon={UserCheck} value={formatNumber(m.dailyActiveUsers.value)} current={m.dailyActiveUsers.value} previous={m.dailyActiveUsers.previous} />
      <StatCard label="Attendance" icon={CalendarCheck} value={formatPercent(m.attendanceRate.value)} current={m.attendanceRate.value} previous={m.attendanceRate.previous} />
      <StatCard label="Course completion" icon={BookCheck} value={formatPercent(m.courseCompletionRate.value)} current={m.courseCompletionRate.value} previous={m.courseCompletionRate.previous} />
      <StatCard label="Video watch hours" icon={PlayCircle} value={formatCompact(m.videoWatchHours.value)} current={m.videoWatchHours.value} previous={m.videoWatchHours.previous} />
      <StatCard label="Assignment completion" icon={ClipboardCheck} value={formatPercent(m.assignmentCompletionRate.value)} current={m.assignmentCompletionRate.value} previous={m.assignmentCompletionRate.previous} />
      <StatCard label="Average exam score" icon={Trophy} value={formatPercent(m.avgExamScore.value)} current={m.avgExamScore.value} previous={m.avgExamScore.previous} />
    </div>
  )
}
