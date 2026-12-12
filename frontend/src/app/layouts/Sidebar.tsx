import { ChevronsLeft, House } from 'lucide-react'
import { useRef, useState } from 'react'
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
  const [pill, setPill] = useState({ top: 0, height: 0, visible: false, slide: false })
  const hideTimer = useRef<number | undefined>(undefined)
  const navRef = useRef<HTMLElement>(null)

  // One dark pill glides to the link under the pointer or keyboard focus, like the website's menus.
  function moveTo(target: EventTarget) {
    const link = (target as HTMLElement).closest<HTMLElement>('a')
    if (!link) return
    window.clearTimeout(hideTimer.current)
    clearHot()
    link.dataset.hot = 'true'
    setPill((p) => ({ top: link.offsetTop, height: link.offsetHeight, visible: true, slide: p.visible }))
  }
  const clearHot = () => navRef.current?.querySelectorAll<HTMLElement>('a[data-hot]').forEach((a) => delete a.dataset.hot)
  const hide = () => {
    window.clearTimeout(hideTimer.current)
    clearHot()
    hideTimer.current = window.setTimeout(() => setPill((p) => ({ ...p, visible: false })), 80)
  }
  if (!user) return null
  const sections = visibleNavigation(user.role, user.permissions)
  const homeLink = (
    <NavLink
      to="/"
      end
      onClick={onNavigate}
      className={({ isActive }) =>
        cn(
          'group relative flex h-9 items-center gap-3 rounded-md px-3 text-sm text-sidebar-foreground/80 z-10 transition-colors hover:text-white focus-visible:text-white data-[hot=true]:text-white',
          isActive && 'bg-[#26364d] font-medium text-white',
          collapsed && 'justify-center px-0',
        )
      }
    >
      {({ isActive }) => (
        <>
          {isActive && (
            <span aria-hidden className="absolute top-1.5 bottom-1.5 left-0 w-[3px] rounded-r bg-sky-300" />
          )}
          <House className={cn('size-[18px] shrink-0', isActive && 'text-sky-300')} aria-hidden />
          {collapsed ? <span className="sr-only">Home</span> : <span className="truncate">Home</span>}
        </>
      )}
    </NavLink>
  )

  return (
    <nav
      ref={navRef}
      aria-label="Main"
      className="relative flex-1 overflow-y-auto px-3 py-4"
      onPointerOver={(e) => moveTo(e.target)}
      onFocus={(e) => moveTo(e.target)}
      onPointerLeave={hide}
      onBlur={hide}
    >
      <span
        aria-hidden
        className={cn(
          'pointer-events-none absolute inset-x-3 top-0 z-0 rounded-md bg-[#26364d] ease-out dark:ring-1 dark:ring-white/20 dark:ring-inset',
          pill.slide ? 'transition-[transform,opacity,height] duration-250' : 'transition-opacity duration-250',
          pill.visible ? 'opacity-100' : 'opacity-0',
        )}
        style={{ height: pill.height, transform: `translateY(${pill.top}px)` }}
      />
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
                      'group relative flex h-9 items-center gap-3 rounded-md px-3 text-sm text-sidebar-foreground/80 z-10 transition-colors hover:text-white focus-visible:text-white data-[hot=true]:text-white',
                      isActive && 'bg-[#26364d] font-medium text-white',
                      collapsed && 'justify-center px-0',
                    )
                  }
                >
                  {({ isActive }) => (
                    <>
                      {isActive && (
                        <span aria-hidden className="absolute top-1.5 bottom-1.5 left-0 w-[3px] rounded-r bg-sky-300" />
                      )}
                      <item.icon className={cn('size-[18px] shrink-0', isActive && 'text-sky-300')} aria-hidden />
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
