import { MutationCache, QueryCache, QueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { ApiError } from './http/apiError'

function shouldRetry(failureCount: number, error: unknown) {
  // Client errors won't fix themselves; retry only network/5xx a couple of times.
  if (error instanceof ApiError && error.status >= 400 && error.status < 500) return false
  return failureCount < 2
}

export const queryClient = new QueryClient({
  queryCache: new QueryCache(),
  mutationCache: new MutationCache({
    onError: (error, _vars, _ctx, mutation) => {
      // Mutations can opt out with meta: { silent: true } when they show their own UI.
      if (mutation.meta?.silent) return
      toast.error(error instanceof Error ? error.message : 'Action failed')
    },
  }),
  defaultOptions: {
    queries: {
      staleTime: 60_000,
      gcTime: 5 * 60_000,
      retry: shouldRetry,
      refetchOnWindowFocus: true,
    },
    mutations: { retry: false },
  },
})

declare module '@tanstack/react-query' {
  interface Register {
    defaultError: Error
    mutationMeta: { silent?: boolean }
  }
}
