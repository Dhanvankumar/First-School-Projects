import { apiClient } from '@/services/http/apiClient'
import type { PageResponse } from '@/types/api'
import type { CreateSchoolInput } from '../schemas/schoolSchema'
import type { School, SchoolListQuery, UpdateSchoolStatusInput } from '../types'

/**
 *  GET   /schools?page&size&sort&q&status → Page<School>
 *  POST  /schools                          → School (creates the school + its admin account)
 *  PATCH /schools/status   {ids,status,reason} → 204
 */
export const schoolsApi = {
  list: (query: SchoolListQuery, signal?: AbortSignal) =>
    apiClient
      .get<PageResponse<School>>('/schools', {
        params: Object.fromEntries(Object.entries(query).filter(([, v]) => v !== undefined && v !== '')),
        signal,
      })
      .then((r) => r.data),

  create: (input: CreateSchoolInput) => apiClient.post<School>('/schools', input).then((r) => r.data),

  updateStatus: (input: UpdateSchoolStatusInput) =>
    apiClient.patch<void>('/schools/status', input).then(() => undefined),
}

export const schoolProfileApi = {
  get: (id: string) => apiClient.get<School>(`/schools/${encodeURIComponent(id)}`).then((r) => r.data),
  setTheme: (id: string, theme: string) =>
    apiClient.patch<void>(`/schools/${encodeURIComponent(id)}/theme`, { theme }).then(() => undefined),
}

export const schoolContentApi = {
  updateProfile: (id: string, input: { tagline: string; about: string }) =>
    apiClient.patch<void>(`/schools/${encodeURIComponent(id)}/profile`, input).then(() => undefined),
}
