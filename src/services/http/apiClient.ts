import axios, { type AxiosError, type InternalAxiosRequestConfig } from 'axios'
import { env } from '@/constants/env'
import { useAuthStore } from '@/store/authStore'
import type { AuthSession } from '@/types/auth'
import { toApiError } from './apiError'

const baseConfig = {
  baseURL: env.apiBaseUrl,
  timeout: 20_000,
  // Sends the HttpOnly refresh cookie; required for /auth/refresh.
  withCredentials: true,
  // Spring Security CookieCsrfTokenRepository defaults.
  xsrfCookieName: 'XSRF-TOKEN',
  xsrfHeaderName: 'X-XSRF-TOKEN',
  headers: { Accept: 'application/json' },
}

/** Bare client for auth endpoints — no interceptors, so refresh can never loop. */
export const authClient = axios.create(baseConfig)

/** Client for every other API call: attaches the bearer token and refreshes on 401. */
export const apiClient = axios.create(baseConfig)

let refreshInFlight: Promise<string> | null = null

/**
 * Exchange the refresh cookie for a new access token. Concurrent callers share
 * one request, so ten parallel 401s trigger a single refresh.
 */
export function refreshSession(): Promise<string> {
  refreshInFlight ??= authClient
    .post<AuthSession>('/auth/refresh')
    .then(({ data }) => {
      useAuthStore.getState().setSession(data)
      return data.accessToken
    })
    .finally(() => {
      refreshInFlight = null
    })
  return refreshInFlight
}

apiClient.interceptors.request.use((config) => {
  const token = useAuthStore.getState().accessToken
  if (token) config.headers.set('Authorization', `Bearer ${token}`)
  return config
})

type RetriableConfig = InternalAxiosRequestConfig & { _retried?: boolean }

apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const original = error.config as RetriableConfig | undefined

    if (error.response?.status === 401 && original && !original._retried) {
      original._retried = true
      try {
        const token = await refreshSession()
        original.headers.set('Authorization', `Bearer ${token}`)
        return apiClient(original)
      } catch (refreshError) {
        useAuthStore.getState().clearSession('expired')
        throw toApiError(refreshError)
      }
    }

    throw toApiError(error)
  },
)
