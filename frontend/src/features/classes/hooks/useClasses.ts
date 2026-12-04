import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { classesApi } from '../api/classesApi'
import type { CreateSchoolClassInput } from '../types'

export const classKeys = {
  all: ['classes'] as const,
  bySchool: (schoolId: string) => [...classKeys.all, schoolId] as const,
}

export function useSchoolClasses(schoolId: string, enabled = true) {
  return useQuery({
    queryKey: classKeys.bySchool(schoolId),
    queryFn: ({ signal }) => classesApi.list(schoolId, signal),
    enabled: enabled && Boolean(schoolId),
  })
}

export function useCreateSchoolClass(schoolId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: CreateSchoolClassInput) => classesApi.create(schoolId, input),
    onSuccess: async (schoolClass) => {
      toast.success(`${schoolClass.name} - ${schoolClass.section} added`)
      await queryClient.invalidateQueries({ queryKey: classKeys.bySchool(schoolId) })
    },
  })
}
