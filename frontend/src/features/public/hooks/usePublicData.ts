import { useQuery } from '@tanstack/react-query'
import { apiClient } from '@/services/http/apiClient'
import { publicApi } from '../api/publicApi'
import type { NoticeCategory } from '../types'

export const publicKeys = {
  schools: ['public', 'schools'] as const,
  notices: (category?: NoticeCategory) => ['public', 'notices', category ?? 'all'] as const,
  events: ['public', 'events'] as const,
}

export const usePublicSchools = () => useQuery({ queryKey: publicKeys.schools, queryFn: publicApi.schools })
export const usePublicNotices = (category?: NoticeCategory) =>
  useQuery({ queryKey: publicKeys.notices(category), queryFn: () => publicApi.notices(category) })
export const usePublicEvents = () => useQuery({ queryKey: publicKeys.events, queryFn: publicApi.events })

/** Schools for the admin pickers (authenticated /schools/options). */
export const useSchoolsOptions = () =>
  useQuery({
    queryKey: ['schools', 'options'],
    queryFn: () => apiClient.get<Array<{ id: string; name: string }>>('/schools/options').then((r) => r.data),
  })
