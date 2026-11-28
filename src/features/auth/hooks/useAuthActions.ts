import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router'
import { ROLE_HOME } from '@/constants/roles'
import { useAuthStore } from '@/store/authStore'
import { authApi } from '../api/authApi'
import { broadcastAuthEvent } from '../utils/authChannel'

export function useLogin(redirectTo?: string) {
  const navigate = useNavigate()
  const setSession = useAuthStore((s) => s.setSession)

  return useMutation({
    mutationFn: authApi.login,
    meta: { silent: true }, // the form renders its own error
    onSuccess: (session) => {
      setSession(session)
      broadcastAuthEvent('login')
      navigate(redirectTo ?? ROLE_HOME[session.user.role], { replace: true })
    },
  })
}

export function useLogout() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const clearSession = useAuthStore((s) => s.clearSession)

  return useMutation({
    mutationFn: authApi.logout,
    onSettled: () => {
      clearSession('logout')
      queryClient.clear() // drop every cached response that belonged to this user
      broadcastAuthEvent('logout')
      navigate('/login', { replace: true })
    },
  })
}
