import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { studentActivityApi } from '../api/studentActivityApi'
import type { UpdateLessonProgressInput } from '../types'

export const studentActivityKeys = {
  all: ['student-activity'] as const,
  byStudent: (studentId: string) => [...studentActivityKeys.all, studentId] as const,
}

export function useStudentActivity(studentId: string | undefined, enabled: boolean) {
  return useQuery({
    queryKey: studentId ? studentActivityKeys.byStudent(studentId) : studentActivityKeys.all,
    queryFn: ({ signal }) => studentActivityApi.get(signal),
    enabled: enabled && Boolean(studentId),
  })
}

export function useUpdateStudentLessonProgress(studentId: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({
      courseId,
      lessonId,
      input,
    }: {
      courseId: string
      lessonId: string
      input: UpdateLessonProgressInput
    }) => studentActivityApi.updateLessonProgress(courseId, lessonId, input),
    onSuccess: async () => {
      toast.success('Lesson marked complete')
      await queryClient.invalidateQueries({ queryKey: studentActivityKeys.byStudent(studentId) })
    },
  })
}
