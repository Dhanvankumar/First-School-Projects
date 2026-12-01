import { apiClient } from '@/services/http/apiClient'
import type { CreateSchoolClassInput, SchoolClass } from '../types'

export const classesApi = {
  list: (schoolId: string, signal?: AbortSignal) =>
    apiClient.get<SchoolClass[]>(`/schools/${encodeURIComponent(schoolId)}/classes`, { signal }).then((r) => r.data),

  create: (schoolId: string, input: CreateSchoolClassInput) =>
    apiClient
      .post<SchoolClass>(`/schools/${encodeURIComponent(schoolId)}/classes`, input)
      .then((r) => r.data),
}
