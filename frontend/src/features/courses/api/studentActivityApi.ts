import { apiClient } from '@/services/http/apiClient'
import type { StudentActivitySummary, UpdateLessonProgressInput } from '../types'

export const studentActivityApi = {
  get: (signal?: AbortSignal) =>
    apiClient.get<StudentActivitySummary>('/students/me/activity', { signal }).then((response) => response.data),

  updateLessonProgress: (courseId: string, lessonId: string, input: UpdateLessonProgressInput) =>
    apiClient
      .put<StudentActivitySummary>(
        `/students/me/courses/${encodeURIComponent(courseId)}/lessons/${encodeURIComponent(lessonId)}/progress`,
        input,
      )
      .then((response) => response.data),
}
