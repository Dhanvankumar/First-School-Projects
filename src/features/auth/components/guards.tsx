import type { ReactNode } from 'react'
import { Navigate, Outlet, useLocation } from 'react-router'
import { FullPageLoader } from '@/components/common/FullPageLoader'
import { ROLE_HOME, type Permission, type Role } from '@/constants/roles'
import { useAuthStore } from '@/store/authStore'

/** Requires a signed-in user; otherwise redirects to /login and remembers the target. */
export function RequireAuth() {
  const status = useAuthStore((s) => s.status)
  const location = useLocation()

  if (status === 'bootstrapping') return <FullPageLoader label="Restoring your session" />
  if (status === 'anonymous') {
    return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />
  }
  return <Outlet />
}

/** Only lets listed roles through; others land on /403. */
export function RequireRole({ roles }: { roles: Role[] }) {
  const role = useAuthStore((s) => s.user?.role)
  if (!role || !roles.includes(role)) return <Navigate to="/403" replace />
  return <Outlet />
}

/** Keeps signed-in users away from /login. */
export function GuestOnly() {
  const status = useAuthStore((s) => s.status)
  const role = useAuthStore((s) => s.user?.role)
  const from = (useLocation().state as { from?: string } | null)?.from
  if (status === 'bootstrapping') return <FullPageLoader />
  // Same target as useLogin, so the two redirects can never disagree.
  if (status === 'authenticated' && role) return <Navigate to={from ?? ROLE_HOME[role]} replace />
  return <Outlet />
}

/** `/` → the signed-in user's own dashboard. */
export function RoleHomeRedirect() {
  const role = useAuthStore((s) => s.user?.role)
  return <Navigate to={role ? ROLE_HOME[role] : '/login'} replace />
}

/** Renders children only when the session has the permission (UI hint, not security). */
export function Can({
  permission,
  children,
  fallback = null,
}: {
  permission: Permission
  children: ReactNode
  fallback?: ReactNode
}) {
  const allowed = useAuthStore((s) => s.user?.permissions.includes(permission) ?? false)
  return allowed ? children : fallback
}
