import { createBrowserRouter, Navigate, Outlet, type RouteObject } from 'react-router'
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
import { PublicLayout } from '@/features/public/components/PublicLayout'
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
  '/super-admin/partner-enquiries': async () => ({
    Component: (await import('@/features/content/pages/PartnerEnquiriesPage')).PartnerEnquiriesPage,
  }),
  '/super-admin/notifications': async () => ({
    Component: (await import('@/features/content/pages/NoticesAdminPage')).NoticesAdminPage,
  }),
  '/super-admin/classes': async () => ({
    Component: (await import('@/features/classes/pages/ClassesPage')).ClassesPage,
  }),
  '/school-admin/classes': async () => ({
    Component: (await import('@/features/classes/pages/ClassesPage')).ClassesPage,
  }),
}



const lazyPage = (load: () => Promise<Record<string, unknown>>, name: string): LazyRoute => async () => ({
  Component: (await load())[name] as never,
})

const ALL_ROLES = ['super-admin', 'school-admin', 'teacher', 'student', 'parent']
function mount(roles: string[], segment: string, lazy: LazyRoute) {
  for (const role of roles) PAGES['/' + role + '/' + segment] = lazy
}
const people = lazyPage(() => import('@/features/school/pages/PeoplePage'), 'PeoplePage')
const staffAdmin = ['super-admin', 'school-admin']
mount(['super-admin', 'school-admin', 'teacher'], 'students', people)
mount(staffAdmin, 'teachers', people)
mount(staffAdmin, 'parents', people)
mount(['super-admin'], 'admins', people)
mount(staffAdmin, 'subjects', lazyPage(() => import('@/features/school/pages/SubjectsPage'), 'SubjectsPage'))
mount(ALL_ROLES, 'timetable', lazyPage(() => import('@/features/school/pages/TimetablePage'), 'TimetablePage'))
mount(ALL_ROLES, 'attendance', lazyPage(() => import('@/features/school/pages/AttendancePage'), 'AttendancePage'))
mount(ALL_ROLES, 'assignments', lazyPage(() => import('@/features/school/pages/AssignmentsPage'), 'AssignmentsPage'))
mount(ALL_ROLES, 'examinations', lazyPage(() => import('@/features/school/pages/ExamsPage'), 'ExamsPage'))
mount(['student', 'parent'], 'results', lazyPage(() => import('@/features/school/pages/ExamsPage'), 'ExamsPage'))
mount(['teacher'], 'classes', lazyPage(() => import('@/features/school/pages/TeacherClassesPage'), 'TeacherClassesPage'))
mount(['school-admin'], 'notifications', lazyPage(() => import('@/features/content/pages/NoticesAdminPage'), 'NoticesAdminPage'))
const workspace = lazyPage(() => import('@/features/schools/pages/SchoolWorkspacePage'), 'SchoolWorkspacePage')
const content = lazyPage(() => import('@/features/content/pages/ContentPage'), 'ContentPage')
mount(['super-admin', 'school-admin'], 'content', content)
const library = lazyPage(() => import('@/features/content/pages/ContentLibraryPage'), 'ContentLibraryPage')
mount(ALL_ROLES, 'library', library)
mount(['school-admin'], 'school', workspace)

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
    children: [
      ...(role === 'SUPER_ADMIN'
        ? [{ path: 'schools/:schoolId', handle: { crumb: 'School workspace' } satisfies RouteHandle, lazy: workspace } as RouteObject]
        : []),
      ...items.map((item): RouteObject => {
      const isHome = item.to === home
      const lazy = PAGES[item.to] ?? (isHome ? roleDashboard : undefined)
      const base = isHome ? { index: true as const } : { path: item.to.slice(home.length + 1) }
      const handle: RouteHandle = { crumb: item.label }
      return lazy
        ? { ...base, handle, lazy }
        : { ...base, handle, element: <ModulePlannedPage title={item.label} phase={item.phase} /> }
      }),
    ],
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
      {
        path: 'forgot-password',
        lazy: async () => ({ Component: (await import('@/features/auth/pages/PasswordResetPages')).ForgotPasswordPage }),
      },
      {
        path: 'reset-password',
        lazy: async () => ({ Component: (await import('@/features/auth/pages/PasswordResetPages')).ResetPasswordPage }),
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
        element: <PublicLayout />,
        children: [
          { path: 'about', lazy: async () => ({ Component: (await import('@/features/public/pages/AboutPage')).AboutPage }) },
          { path: 'schools', element: <Navigate to="/" replace /> },
          { path: 'schools/:schoolId', lazy: async () => ({ Component: (await import('@/features/public/pages/SchoolDetailPage')).SchoolDetailPage }) },
          { path: 'schools/:schoolId/admin', lazy: async () => ({ Component: (await import('@/features/public/pages/SchoolPortalRedirect')).SchoolPortalRedirect }) },
          { path: 'courses', lazy: async () => ({ Component: (await import('@/features/public/pages/CoursesPage')).CoursesPage }) },
          { path: 'achievements', lazy: async () => ({ Component: (await import('@/features/public/pages/AchievementsPage')).AchievementsPage }) },
          { path: 'notices', lazy: async () => ({ Component: (await import('@/features/public/pages/NoticesPage')).NoticesPage }) },
          { path: 'events', lazy: async () => ({ Component: (await import('@/features/public/pages/EventsPage')).EventsPage }) },
          { path: 'gallery', lazy: async () => ({ Component: (await import('@/features/public/pages/GalleryPage')).GalleryPage }) },
          { path: 'contact', lazy: async () => ({ Component: (await import('@/features/public/pages/ContactPage')).ContactPage }) },
          { path: 'partner-with-us', lazy: async () => ({ Component: (await import('@/features/public/pages/PartnerPage')).PartnerPage }) },
          { path: 'faqs', lazy: async () => ({ Component: (await import('@/features/public/pages/FaqsPage')).FaqsPage }) },
        ],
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
