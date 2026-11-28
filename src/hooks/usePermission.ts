import type { Permission, Role } from '@/constants/roles'
import { useAuthStore } from '@/store/authStore'

/** UI-level check only. The backend re-checks every request. */
export function usePermission(permission: Permission): boolean {
  return useAuthStore((s) => s.user?.permissions.includes(permission) ?? false)
}

export function useHasRole(...roles: Role[]): boolean {
  return useAuthStore((s) => (s.user ? roles.includes(s.user.role) : false))
}
