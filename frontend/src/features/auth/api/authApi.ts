import { apiClient, authClient } from '@/services/http/apiClient'
import { toApiError } from '@/services/http/apiError'
import type { AuthSession, AuthUser } from '@/types/auth'
import type { LoginInput } from '../schemas/loginSchema'

/**
 * Spring Boot contract
 *  POST /auth/login    body {email,password} → AuthSession, Set-Cookie: refresh_token (HttpOnly)
 *  POST /auth/refresh  cookie refresh_token  → AuthSession (rotates the cookie)
 *  POST /auth/logout   cookie refresh_token  → 204, clears the cookie and revokes the token
 *  GET  /auth/me       bearer                → AuthUser
 */
export const authApi = {
  async login(input: LoginInput): Promise<AuthSession> {
    try {
      const { data } = await authClient.post<AuthSession>('/auth/login', input)
      return data
    } catch (error) {
      throw toApiError(error)
    }
  },

  async logout(): Promise<void> {
    try {
      await authClient.post('/auth/logout')
    } catch {
      // Logging out locally must succeed even if the server call fails.
    }
  },

  async me(): Promise<AuthUser> {
    const { data } = await apiClient.get<AuthUser>('/auth/me')
    return data
  },
}

export const passwordResetApi = {
  /** Always succeeds (204) so the response never reveals whether an email has an account. */
  async forgot(email: string): Promise<void> {
    try {
      await authClient.post('/auth/forgot-password', { email })
    } catch (error) {
      throw toApiError(error)
    }
  },

  async reset(token: string, password: string): Promise<void> {
    try {
      await authClient.post('/auth/reset-password', { token, password })
    } catch (error) {
      throw toApiError(error)
    }
  },
}
