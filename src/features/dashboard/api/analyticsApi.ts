import { apiClient } from '@/services/http/apiClient'
import type {
  ActivityItem,
  AnalyticsFilters,
  DashboardSummary,
  PlatformOverview,
  SchoolComparisonRow,
  SchoolOption,
  TrendPoint,
} from '../types'

const params = ({ from, to, schoolId }: AnalyticsFilters) => ({
  from,
  to,
  ...(schoolId ? { schoolId } : {}),
})

export const analyticsApi = {
  overview: (filters: AnalyticsFilters, signal?: AbortSignal) =>
    apiClient
      .get<PlatformOverview>('/analytics/platform/overview', { params: params(filters), signal })
      .then((r) => r.data),

  trends: (filters: AnalyticsFilters, signal?: AbortSignal) =>
    apiClient
      .get<{ points: TrendPoint[] }>('/analytics/platform/trends', { params: params(filters), signal })
      .then((r) => r.data.points),

  schoolComparison: (filters: AnalyticsFilters, signal?: AbortSignal) =>
    apiClient
      .get<{ schools: SchoolComparisonRow[] }>('/analytics/platform/school-comparison', {
        params: { from: filters.from, to: filters.to, limit: 10 },
        signal,
      })
      .then((r) => r.data.schools),

  recentActivity: (schoolId: string | null, signal?: AbortSignal) =>
    apiClient
      .get<{ items: ActivityItem[] }>('/activity', { params: { limit: 12, ...(schoolId ? { schoolId } : {}) }, signal })
      .then((r) => r.data.items),

  schoolOptions: (signal?: AbortSignal) =>
    apiClient.get<SchoolOption[]>('/schools/options', { signal }).then((r) => r.data),

  mySummary: (signal?: AbortSignal) =>
    apiClient.get<DashboardSummary>('/dashboard/summary', { signal }).then((r) => r.data),
}
