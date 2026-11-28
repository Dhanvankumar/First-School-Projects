import { create } from 'zustand'
import type { AuthSession, AuthUser } from '@/types/auth'

export type AuthStatus = 'bootstrapping' | 'authenticated' | 'anonymous'
export type SessionEndReason = 'logout' | 'expired' | null

interface AuthState {
  status: AuthStatus
  /** Kept in memory only — never written to localStorage/sessionStorage. */
  accessToken: string | null
  user: AuthUser | null
  endReason: SessionEndReason
  setSession: (session: AuthSession) => void
  clearSession: (reason?: SessionEndReason) => void
}

export const useAuthStore = create<AuthState>()((set) => ({
  status: 'bootstrapping',
  accessToken: null,
  user: null,
  endReason: null,
  setSession: ({ accessToken, user }) =>
    set({ status: 'authenticated', accessToken, user, endReason: null }),
  clearSession: (reason = null) =>
    set({ status: 'anonymous', accessToken: null, user: null, endReason: reason }),
}))

export const selectUser = (state: AuthState) => state.user
