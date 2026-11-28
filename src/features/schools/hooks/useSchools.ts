import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { analyticsKeys } from '@/features/dashboard/hooks/useAnalytics'
import type { PageResponse } from '@/types/api'
import { schoolsApi } from '../api/schoolsApi'
import type { School, SchoolListQuery, UpdateSchoolStatusInput } from '../types'

export const schoolKeys = {
  all: ['schools'] as const,
  lists: () => [...schoolKeys.all, 'list'] as const,
  list: (q: SchoolListQuery) => [...schoolKeys.lists(), q] as const,
}

export function useSchoolsList(query: SchoolListQuery) {
  return useQuery({
    queryKey: schoolKeys.list(query),
    queryFn: ({ signal }) => schoolsApi.list(query, signal),
    placeholderData: keepPreviousData,
  })
}

export function useCreateSchool() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: schoolsApi.create,
    meta: { silent: true }, // the wizard shows server errors inline
    onSuccess: (school) => {
      toast.success(`${school.name} registered`, {
        description: 'The school admin will receive an email to set their password.',
      })
      return Promise.all([
        queryClient.invalidateQueries({ queryKey: schoolKeys.all }),
        queryClient.invalidateQueries({ queryKey: analyticsKeys.all }),
      ])
    },
  })
}

/**
 * Activate / suspend with an optimistic update: the badge flips instantly and
 * rolls back if the server refuses.
 */
export function useUpdateSchoolStatus() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: schoolsApi.updateStatus,
    onMutate: async ({ ids, status }: UpdateSchoolStatusInput) => {
      await queryClient.cancelQueries({ queryKey: schoolKeys.lists() })
      const snapshot = queryClient.getQueriesData<PageResponse<School>>({ queryKey: schoolKeys.lists() })
      queryClient.setQueriesData<PageResponse<School>>({ queryKey: schoolKeys.lists() }, (page) =>
        page
          ? { ...page, content: page.content.map((s) => (ids.includes(s.id) ? { ...s, status } : s)) }
          : page,
      )
      return { snapshot }
    },
    onError: (_err, _vars, context) => {
      context?.snapshot.forEach(([key, data]) => queryClient.setQueryData(key, data))
    },
    onSuccess: (_data, { ids, status }) => {
      toast.success(
        `${ids.length === 1 ? 'School' : `${ids.length} schools`} ${status === 'ACTIVE' ? 'activated' : 'suspended'}`,
      )
    },
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: schoolKeys.all }),
        queryClient.invalidateQueries({ queryKey: analyticsKeys.all }),
      ]),
  })
}
