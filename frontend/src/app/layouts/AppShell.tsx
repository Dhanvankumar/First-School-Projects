import * as DialogPrimitive from '@radix-ui/react-dialog'
import { Menu, Search, X } from 'lucide-react'
import { Suspense } from 'react'
import { Link, Outlet, useLocation, useNavigate } from 'react-router'
import { Breadcrumbs } from '@/components/common/Breadcrumbs'
import { ErrorBoundary } from '@/components/common/ErrorBoundary'
import { RouteFallback } from '@/components/common/FullPageLoader'
import { ThemeToggle } from '@/components/common/ThemeToggle'
import { Button } from '@/components/ui/button'
import { Dialog, SheetContent } from '@/components/ui/dialog'
import { useSchoolOptions } from '@/features/dashboard/hooks/useAnalytics'
import { useAuthStore } from '@/store/authStore'
import { useSchoolScope } from '@/store/schoolScopeStore'
import { useUiStore } from '@/store/uiStore'
import { schoolThemeStyle } from '@/utils/schoolTheme'
import { CommandPalette } from './CommandPalette'
import { DesktopSidebar, SidebarBrand, SidebarNav } from './Sidebar'
import { UserMenu } from './UserMenu'

export function AppShell() {
  const location = useLocation()
  const mobileOpen = useUiStore((s) => s.mobileNavOpen)
  const setMobileOpen = useUiStore((s) => s.setMobileNavOpen)
  const setCommandOpen = useUiStore((s) => s.setCommandOpen)
  const user = useAuthStore((s) => s.user)
  const navigate = useNavigate()
  const scopeId = useSchoolScope((s) => s.schoolId)
  const exitScope = useSchoolScope((s) => s.exit)
  const isSuperAdmin = user?.role === 'SUPER_ADMIN'
  const options = useSchoolOptions(isSuperAdmin && Boolean(scopeId))
  const managed = isSuperAdmin ? options.data?.find((o) => o.id === scopeId) : undefined
  // Every school wears its own colours: the school being managed (Super Admin) or the user's own school.
  const themeStyle = managed
    ? schoolThemeStyle(managed.theme, managed.id)
    : !isSuperAdmin && user?.schoolId
      ? schoolThemeStyle(user.schoolTheme, user.schoolId)
      : undefined

  return (
    <div className="flex min-h-dvh" style={themeStyle}>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[60] focus:rounded-md focus:bg-card focus:px-3 focus:py-2 focus:shadow"
      >
        Skip to content
      </a>

      <DesktopSidebar />

      {/* Mobile / tablet navigation drawer */}
      <Dialog open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent className="bg-sidebar text-sidebar-foreground lg:hidden">
          <DialogPrimitive.Title className="sr-only">Navigation</DialogPrimitive.Title>
          <DialogPrimitive.Description className="sr-only">Main navigation menu</DialogPrimitive.Description>
          <SidebarBrand />
          <SidebarNav onNavigate={() => setMobileOpen(false)} />
        </SheetContent>
      </Dialog>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center gap-3 border-b border-border/60 bg-background/75 px-4 shadow-[0_8px_30px_-16px_oklch(0.18_0.045_205_/_0.38)] backdrop-blur-xl backdrop-saturate-150 supports-[backdrop-filter]:bg-background/65 sm:px-6">
          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden"
            aria-label="Open navigation"
            onClick={() => setMobileOpen(true)}
          >
            <Menu />
          </Button>
          <div className="hidden min-w-0 flex-1 md:block">
            <Breadcrumbs />
          </div>
          <div className="ml-auto flex items-center gap-1 sm:gap-2">
            <button
              type="button"
              onClick={() => setCommandOpen(true)}
              className="flex h-9 cursor-pointer items-center gap-2 rounded-md border bg-card px-3 text-sm text-muted-foreground shadow-xs hover:text-foreground sm:w-60"
              aria-label="Search (Ctrl+K)"
            >
              <Search className="size-4" aria-hidden />
              <span className="hidden sm:inline">Search…</span>
              <kbd className="ml-auto hidden rounded border bg-muted px-1.5 text-[10px] font-medium sm:inline">Ctrl K</kbd>
            </button>
            <ThemeToggle />
            <UserMenu />
          </div>
        </header>

        <main id="main" className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {managed && (
            <div
              className="mb-5 flex flex-wrap items-center gap-3 rounded-2xl px-4 py-2.5 text-sm text-white shadow-sm"
              style={{ background: 'linear-gradient(135deg, var(--school-from), var(--school-to))' }}
            >
              <span className="opacity-90">Managing</span>
              <Link to={`/super-admin/schools/`} className="font-semibold underline-offset-4 hover:underline">{managed.name}</Link>
              <button
                type="button"
                onClick={() => { exitScope(); navigate('/super-admin/schools') }}
                className="ml-auto inline-flex cursor-pointer items-center gap-1 rounded-full bg-white/20 px-3 py-1 font-medium hover:bg-white/30"
              >
                <X className="size-4" aria-hidden /> All schools
              </button>
            </div>
          )}
          <ErrorBoundary resetKey={location.pathname}>
            <Suspense fallback={<RouteFallback />}>
              <Outlet />
            </Suspense>
          </ErrorBoundary>
        </main>
      </div>

      <CommandPalette />
    </div>
  )
}
