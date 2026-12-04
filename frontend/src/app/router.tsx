import { createBrowserRouter, Outlet, type RouteObject } from 'react-router'
import { RouteFallback } from '@/components/common/FullPageLoader'
import type { RouteHandle } from '@/components/common/Breadcrumbs'
import { NAVIGATION } from '@/constants/navigation'
import { ROLE_HOME, ROLE_LABEL, type Role } from '@/constants/roles'
import { ChatAssistant } from '@/components/common/ChatAssistant'
import { GuestOnly, RequireAuth, RequireRole } from '@/features/auth/components/guards'
import {
  ForbiddenPage,
  NotFoundPage,
  RouteErrorPage,
  UnauthorizedPage,
} from '@/features/auth/pages/StatusPages'
import { AppShell } from './layouts/AppShell'
import { ModulePlannedPage } from './layouts/ModulePlannedPage'

type LazyRoute = NonNullable<RouteObject['lazy']>

/**
 * Implemented screens, keyed by absolute path. Each is its own lazy chunk, so a
 * student never downloads Super Admin code. Any NAVIGATION entry not listed here
 * gets an honest "planned for Phase N" page until its module ships.
 */
const PAGES: Record<string, LazyRoute> = {
  '/super-admin': async () => ({
    Component: (await import('@/features/dashboard/pages/SuperAdminDashboardPage')).SuperAdminDashboardPage,
  }),
  '/super-admin/schools': async () => ({
    Component: (await import('@/features/schools/pages/SchoolsPage')).SchoolsPage,
  }),
  '/super-admin/classes': async () => ({
    Component: (await import('@/features/classes/pages/ClassesPage')).ClassesPage,
  }),
  '/school-admin/classes': async () => ({
    Component: (await import('@/features/classes/pages/ClassesPage')).ClassesPage,
  }),
}

const roleDashboard: LazyRoute = async () => ({
  Component: (await import('@/features/dashboard/pages/RoleDashboardPage')).RoleDashboardPage,
})

function roleRoutes(role: Role): RouteObject {
  const home = ROLE_HOME[role]
  const items = NAVIGATION[role].flatMap((s) => s.items)

  return {
    path: home.slice(1),
    element: <RequireRole roles={[role]} />,
    handle: { crumb: ROLE_LABEL[role] } satisfies RouteHandle,
    children: items.map((item): RouteObject => {
      const isHome = item.to === home
      const lazy = PAGES[item.to] ?? (isHome ? roleDashboard : undefined)
      const base = isHome ? { index: true as const } : { path: item.to.slice(home.length + 1) }
      const handle: RouteHandle = { crumb: item.label }
      return lazy
        ? { ...base, handle, lazy }
        : { ...base, handle, element: <ModulePlannedPage title={item.label} phase={item.phase} /> }
    }),
  }
}

const ROLES: Role[] = ['SUPER_ADMIN', 'SCHOOL_ADMIN', 'TEACHER', 'STUDENT', 'PARENT']

export const router = createBrowserRouter([
  {
    element: (
      <>
        <Outlet />
        <ChatAssistant />
      </>
    ),
    errorElement: <RouteErrorPage />,
    hydrateFallbackElement: <RouteFallback />,
    children: [
      {
        element: <GuestOnly />,
        children: [
          {
            path: 'login',
            lazy: async () => ({ Component: (await import('@/features/auth/pages/LoginPage')).LoginPage }),
          },
        ],
      },
      { path: '401', element: <UnauthorizedPage /> },
      { path: '403', element: <ForbiddenPage /> },
      {
        index: true,
        lazy: async () => ({
          Component: (await import('@/features/public/pages/PublicHomePage')).PublicHomePage,
        }),
      },
      {
        path: 'courses/:courseId',
        lazy: async () => ({
          Component: (await import('@/features/courses/pages/CourseDetailPage')).CourseDetailPage,
        }),
      },
      {
        path: 'courses/:courseId/learn',
        lazy: async () => ({
          Component: (await import('@/features/courses/pages/CoursePlayerPage')).CoursePlayerPage,
        }),
      },
      {
        element: <RequireAuth />,
        children: [{ element: <AppShell />, children: ROLES.map(roleRoutes) }],
      },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
])
