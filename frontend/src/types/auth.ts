import type { Permission, Role } from '@/constants/roles'

export interface AuthUser {
  id: string
  fullName: string
  email: string
  role: Role
  /** null for the Super Admin, who is not bound to a school */
  schoolId: string | null
  schoolName: string | null
  avatarUrl: string | null
  /** The user's school's colour theme key, or null to use the derived default */
  schoolTheme?: string | null
  permissions: Permission[]
}

/**
 * Returned by /auth/login and /auth/refresh. The refresh token never reaches
 * JavaScript: the backend sets it as an HttpOnly, Secure, SameSite cookie.
 */
export interface AuthSession {
  accessToken: string
  /** access-token lifetime in seconds */
  expiresIn: number
  user: AuthUser
}
