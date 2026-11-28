import { isAxiosError } from 'axios'
import type { ProblemDetail } from '@/types/api'

/** Normalised error thrown by every API call, so UI code handles one shape. */
export class ApiError extends Error {
  readonly status: number
  readonly problem: ProblemDetail
  readonly fieldErrors: Record<string, string[]>

  constructor(status: number, problem: ProblemDetail) {
    super(problem.detail || problem.title || defaultMessage(status))
    this.name = 'ApiError'
    this.status = status
    this.problem = problem
    this.fieldErrors = problem.errors ?? {}
  }

  get isNetworkError() {
    return this.status === 0
  }
}

function defaultMessage(status: number) {
  if (status === 0) return 'Cannot reach the server. Check your connection and try again.'
  if (status === 401) return 'Your session has ended. Please sign in again.'
  if (status === 403) return 'You do not have permission to do this.'
  if (status === 404) return 'The requested item was not found.'
  if (status === 409) return 'This conflicts with existing data.'
  if (status >= 500) return 'The server ran into a problem. Please try again shortly.'
  return 'Something went wrong.'
}

export function toApiError(error: unknown): ApiError {
  if (error instanceof ApiError) return error
  if (isAxiosError<ProblemDetail>(error)) {
    if (!error.response) return new ApiError(0, { title: defaultMessage(0) })
    const data = error.response.data
    const problem: ProblemDetail = typeof data === 'object' && data !== null ? data : {}
    return new ApiError(error.response.status, problem)
  }
  return new ApiError(-1, { title: error instanceof Error ? error.message : 'Unexpected error' })
}

export function errorMessage(error: unknown) {
  return toApiError(error).message
}
