import { ChevronsLeft, House } from 'lucide-react'
import { NavLink } from 'react-router'
import { BrandMark, BrandName } from '@/components/common/BrandMark'
import { Tooltip } from '@/components/ui/tooltip'
import { visibleNavigation } from '@/constants/navigation'
import { ROLE_HOME, ROLE_LABEL } from '@/constants/roles'
import { useAuthStore } from '@/store/authStore'
import { useUiStore } from '@/store/uiStore'
import { cn } from '@/utils/cn'

export function SidebarNav({ collapsed = false, onNavigate }: { collapsed?: boolean; onNavigate?: () => void }) {
  const user = useAuthStore((s) => s.user)
  if (!user) return null
  const sections = visibleNavigation(user.role, user.permissions)
  const homeLink = (
    <NavLink
      to="/"
      end
      onClick={onNavigate}
      className={({ isActive }) =>
        cn(
          'group relative flex h-9 items-center gap-3 rounded-md px-3 text-sm text-sidebar-foreground/80 transition-colors hover:bg-sidebar-accent hover:text-[#ececec] dark:hover:text-[#d8d4c9]',
          isActive && 'bg-sidebar-accent font-medium text-[#ececec] dark:text-[#d8d4c9]',
          collapsed && 'justify-center px-0',
        )
      }
    >
      {({ isActive }) => (
        <>
          {isActive && (
            <span aria-hidden className="absolute top-1.5 bottom-1.5 left-0 w-[3px] rounded-r bg-gold" />
          )}
          <House className={cn('size-[18px] shrink-0', isActive && 'text-gold')} aria-hidden />
          {collapsed ? <span className="sr-only">Home</span> : <span className="truncate">Home</span>}
        </>
      )}
    </NavLink>
  )

  return (
    <nav aria-label="Main" className="flex-1 overflow-y-auto px-3 py-4">
      <div className="mb-5">
        <ul className="grid gap-0.5">
          <li>
            {collapsed ? (
              <Tooltip content="Home" side="right">{homeLink}</Tooltip>
            ) : (
              homeLink
            )}
          </li>
        </ul>
      </div>
      {sections.map((section) => (
        <div key={section.title} className="mb-5 last:mb-0">
          {!collapsed && (
            <p className="mb-1.5 px-3 text-[11px] font-semibold tracking-[0.14em] text-sidebar-muted uppercase">
              {section.title}
            </p>
          )}
          <ul className="grid gap-0.5">
            {section.items.map((item) => {
              const link = (
                <NavLink
                  to={item.to}
                  end={item.to === ROLE_HOME[user.role]}
                  onClick={onNavigate}
                  className={({ isActive }) =>
                    cn(
                      'group relative flex h-9 items-center gap-3 rounded-md px-3 text-sm text-sidebar-foreground/80 transition-colors hover:bg-sidebar-accent hover:text-[#ececec] dark:hover:text-[#d8d4c9]',
                      isActive && 'bg-sidebar-accent font-medium text-[#ececec] dark:text-[#d8d4c9]',
                      collapsed && 'justify-center px-0',
                    )
                  }
                >
                  {({ isActive }) => (
                    <>
                      {isActive && (
                        <span aria-hidden className="absolute top-1.5 bottom-1.5 left-0 w-[3px] rounded-r bg-gold" />
                      )}
                      <item.icon className={cn('size-[18px] shrink-0', isActive && 'text-gold')} aria-hidden />
                      {collapsed ? <span className="sr-only">{item.label}</span> : <span className="truncate">{item.label}</span>}
                    </>
                  )}
                </NavLink>
              )
              return (
                <li key={item.to}>
                  {collapsed ? (
                    <Tooltip content={item.label} side="right">
                      {link}
                    </Tooltip>
                  ) : (
                    link
                  )}
                </li>
              )
            })}
          </ul>
        </div>
      ))}
    </nav>
  )
}

export function SidebarBrand({ collapsed = false }: { collapsed?: boolean }) {
  const role = useAuthStore((s) => s.user?.role)
  const schoolName = useAuthStore((s) => s.user?.schoolName)
  return (
    <div className={cn('sticky top-0 z-10 flex h-16 shrink-0 items-center gap-3 border-b border-sidebar-border bg-sidebar/95 px-4 backdrop-blur-xl', collapsed && 'justify-center px-0')}>
      <BrandMark />
      {!collapsed && (
        <div className="min-w-0">
          <BrandName />
          {role && (
            <p className="mt-0.5 truncate text-[11px] text-sidebar-muted">{schoolName ?? ROLE_LABEL[role]}</p>
          )}
        </div>
      )}
    </div>
  )
}

export function DesktopSidebar() {
  const collapsed = useUiStore((s) => s.sidebarCollapsed)
  const toggle = useUiStore((s) => s.toggleSidebar)

  return (
    <aside
      className={cn(
        'sticky top-0 hidden h-dvh shrink-0 flex-col bg-sidebar text-sidebar-foreground transition-[width] duration-200 lg:flex',
        collapsed ? 'w-[72px]' : 'w-64',
      )}
    >
      <SidebarBrand collapsed={collapsed} />
      <SidebarNav collapsed={collapsed} />
      <div className="border-t border-sidebar-border p-3">
        <button
          type="button"
          onClick={toggle}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          aria-expanded={!collapsed}
          className={cn(
            'flex h-9 w-full cursor-pointer items-center gap-3 rounded-md px-3 text-sm text-sidebar-muted hover:bg-sidebar-accent hover:text-[#ececec] dark:hover:text-[#d8d4c9]',
            collapsed && 'justify-center px-0',
          )}
        >
          <ChevronsLeft className={cn('size-[18px] transition-transform', collapsed && 'rotate-180')} aria-hidden />
          {!collapsed && 'Collapse'}
        </button>
      </div>
    </aside>
  )
}
