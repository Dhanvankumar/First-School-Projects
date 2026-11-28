import { useEffect, type ReactNode } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { refreshSession } from '@/services/http/apiClient'
import { useAuthStore } from '@/store/authStore'
import { onAuthEvent } from '../utils/authChannel'

/**
 * On page load the access token is gone (it lives only in memory), so we ask the
 * backend to mint a new one from the HttpOnly refresh cookie. Guards wait for
 * this to finish (status "bootstrapping") before deciding where to send the user.
 */
export function AuthBootstrap({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient()

  useEffect(() => {
    if (useAuthStore.getState().status !== 'bootstrapping') return
    refreshSession().catch(() => useAuthStore.getState().clearSession(null))
  }, [])

  // Keep tabs in sync: logout in one tab logs out all; login elsewhere re-syncs here.
  useEffect(
    () =>
      onAuthEvent((event) => {
        if (event === 'logout') {
          useAuthStore.getState().clearSession('logout')
          queryClient.clear()
        } else {
          refreshSession().catch(() => undefined)
        }
      }),
    [queryClient],
  )

  // Refresh shortly before the access token expires so users are never bounced mid-task.
  const accessToken = useAuthStore((s) => s.accessToken)
  useEffect(() => {
    if (!accessToken) return
    const expiresAt = decodeExpiry(accessToken)
    if (!expiresAt) return
    const delay = Math.max(expiresAt - Date.now() - 60_000, 5_000)
    const id = window.setTimeout(() => {
      refreshSession().catch(() => useAuthStore.getState().clearSession('expired'))
    }, delay)
    return () => window.clearTimeout(id)
  }, [accessToken])

  return children
}

/** Reads `exp` from a JWT payload for scheduling only — never used for authorization. */
function decodeExpiry(jwt: string): number | null {
  try {
    const payload = jwt.split('.')[1]
    if (!payload) return null
    const json = JSON.parse(atob(payload.replace(/-/g, '+').replace(/_/g, '/'))) as { exp?: number }
    return json.exp ? json.exp * 1000 : null
  } catch {
    return null
  }
}
