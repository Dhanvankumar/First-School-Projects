import type { Role } from '@/constants/roles'
import type { DateRange } from '@/types/api'

/** A metric for the selected period, with the equivalent previous period for deltas. */
export interface Metric {
  value: number
  previous: number | null
}

export interface PlatformOverview {
  totalSchools: Metric
  activeSchools: Metric
  inactiveSchools: Metric
  totalStudents: Metric
  totalTeachers: Metric
  dailyActiveUsers: Metric
  attendanceRate: Metric
  courseCompletionRate: Metric
  videoWatchHours: Metric
  assignmentCompletionRate: Metric
  avgExamScore: Metric
  generatedAt: string
}

export interface TrendPoint {
  date: string
  activeUsers: number
  attendanceRate: number
  videoWatchHours: number
  assignmentsSubmitted: number
}

export interface SchoolComparisonRow {
  schoolId: string
  schoolName: string
  students: number
  attendanceRate: number
  avgExamScore: number
  courseCompletionRate: number
}

export interface ActivityItem {
  id: string
  actorName: string
  actorRole: Role
  action: string
  target: string
  schoolName: string | null
  occurredAt: string
}

export interface SchoolOption {
  id: string
  name: string
  theme?: string | null
}

export interface AnalyticsFilters extends DateRange {
  schoolId: string | null
}

/** Role-specific summary for School Admin / Teacher / Student / Parent dashboards. */
export interface DashboardSummary {
  title: string
  subtitle: string | null
  cards: {
    key: string
    label: string
    value: number
    previous: number | null
    format: 'number' | 'percent' | 'currency' | 'hours'
  }[]
  generatedAt: string
}
