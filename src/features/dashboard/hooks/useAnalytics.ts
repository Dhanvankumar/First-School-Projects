import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useTransition } from 'react'
import { useSearchParams } from 'react-router'
import type { DateRange } from '@/types/api'
import { isRangePreset, resolveRange, type RangePreset } from '@/utils/dateRange'
import { analyticsApi } from '../api/analyticsApi'
import type { AnalyticsFilters } from '../types'

export const analyticsKeys = {
  all: ['analytics'] as const,
  overview: (f: AnalyticsFilters) => [...analyticsKeys.all, 'overview', f] as const,
  trends: (f: AnalyticsFilters) => [...analyticsKeys.all, 'trends', f] as const,
  comparison: (f: AnalyticsFilters) => [...analyticsKeys.all, 'comparison', f.from, f.to] as const,
  activity: (schoolId: string | null) => [...analyticsKeys.all, 'activity', schoolId] as const,
  schoolOptions: () => ['schools', 'options'] as const,
  summary: () => ['dashboard', 'summary'] as const,
}

/**
 * Dashboard filters live in the URL (?range=30d&school=…), so a filtered view can
 * be bookmarked or shared. Updates run in a transition to keep inputs responsive.
 */
export function useAnalyticsFilters() {
  const [params, setParams] = useSearchParams()
  const [isPending, startTransition] = useTransition()

  const rawPreset = params.get('range')
  const preset: RangePreset = isRangePreset(rawPreset) ? rawPreset : '30d'
  const range = resolveRange(preset, params.get('from'), params.get('to'))
  const schoolId = params.get('school')
  const filters: AnalyticsFilters = { ...range, schoolId }

  const update = (mutate: (next: URLSearchParams) => void) =>
    startTransition(() =>
      setParams(
        (prev) => {
          const next = new URLSearchParams(prev)
          mutate(next)
          return next
        },
        { replace: true },
      ),
    )

  return {
    filters,
    preset,
    isPending,
    setPreset: (p: RangePreset) =>
      update((n) => {
        n.set('range', p)
        if (p !== 'custom') {
          n.delete('from')
          n.delete('to')
        }
      }),
    setCustomRange: ({ from, to }: DateRange) =>
      update((n) => {
        n.set('range', 'custom')
        n.set('from', from)
        n.set('to', to)
      }),
    setSchool: (id: string | null) => update((n) => (id ? n.set('school', id) : n.delete('school'))),
  }
}

export function usePlatformOverview(filters: AnalyticsFilters) {
  return useQuery({
    queryKey: analyticsKeys.overview(filters),
    queryFn: ({ signal }) => analyticsApi.overview(filters, signal),
    placeholderData: keepPreviousData,
  })
}

export function usePlatformTrends(filters: AnalyticsFilters) {
  return useQuery({
    queryKey: analyticsKeys.trends(filters),
    queryFn: ({ signal }) => analyticsApi.trends(filters, signal),
    placeholderData: keepPreviousData,
  })
}

export function useSchoolComparison(filters: AnalyticsFilters) {
  return useQuery({
    queryKey: analyticsKeys.comparison(filters),
    queryFn: ({ signal }) => analyticsApi.schoolComparison(filters, signal),
    placeholderData: keepPreviousData,
  })
}

export function useRecentActivity(schoolId: string | null) {
  return useQuery({
    queryKey: analyticsKeys.activity(schoolId),
    queryFn: ({ signal }) => analyticsApi.recentActivity(schoolId, signal),
    refetchInterval: 60_000,
  })
}

export function useSchoolOptions(enabled = true) {
  return useQuery({
    queryKey: analyticsKeys.schoolOptions(),
    queryFn: ({ signal }) => analyticsApi.schoolOptions(signal),
    staleTime: 10 * 60_000,
    enabled,
  })
}

export function useMyDashboardSummary() {
  return useQuery({
    queryKey: analyticsKeys.summary(),
    queryFn: ({ signal }) => analyticsApi.mySummary(signal),
  })
}
