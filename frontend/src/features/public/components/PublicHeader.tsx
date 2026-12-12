import { ArrowUpRight, ChevronDown, Menu } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router'
import { BrandMark, BrandName } from '@/components/common/BrandMark'
import { ThemeToggle } from '@/components/common/ThemeToggle'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useUiStore } from '@/store/uiStore'
import { PRIMARY_NAV } from '../data/nav'
import { usePublicSchools } from '../hooks/usePublicData'
import { NavMenuLinks } from './NavMenuLinks'

/** Sticky glass header shared by every public page. Styling lives in globals.css (.public-header). */
export function PublicHeader() {
  const menuOpen = useUiStore((s) => s.publicOverlay === 'menu')
  const schoolsOpen = useUiStore((s) => s.publicOverlay === 'more')
  const schools = usePublicSchools().data ?? []
  const schoolLinks = schools.map((s) => ({ to: `/schools/${s.id}/admin`, label: s.name }))
  // Phones get one flat list: the "Our Schools" entry is replaced by the schools themselves.
  const mobileLinks = PRIMARY_NAV.flatMap((item) => (item.to === '/schools' ? schoolLinks : [item]))
  const setPublicOverlay = useUiStore((s) => s.setPublicOverlay)
  const { pathname } = useLocation()
  const navRef = useRef<HTMLElement>(null)
  const [pill, setPill] = useState({ left: 0, top: 0, width: 0, height: 0, visible: false, slide: false })

  // One dark pill glides to the link under the pointer or keyboard focus, like the hamburger menu.
  function moveTo(target: EventTarget) {
    const link = (target as HTMLElement).closest<HTMLElement>('a')
    if (!link || !navRef.current?.contains(link)) return
    setPill((p) => ({ left: link.offsetLeft, top: link.offsetTop, width: link.offsetWidth, height: link.offsetHeight, visible: true, slide: p.visible }))
  }
  const hidePill = () => setPill((p) => ({ ...p, visible: false }))

  // Leaving the page with a menu open must not reopen it on return.
  useEffect(
    () => () => {
      setPublicOverlay('menu', false)
      setPublicOverlay('more', false)
    },
    [setPublicOverlay],
  )
  useEffect(() => {
    setPublicOverlay('more', false)
    setPublicOverlay('menu', false)
  }, [pathname, setPublicOverlay])


  return (
    <header className="public-header">
      <Link to="/" className="public-brand" aria-label="Arun Sir Ganga Ghaat home">
        <BrandMark className="size-11" />
        <BrandName />
      </Link>
      <nav
        ref={navRef}
        className="public-nav"
        aria-label="Main navigation"
        onPointerOver={(e) => moveTo(e.target)}
        onFocus={(e) => moveTo(e.target)}
        onPointerLeave={hidePill}
        onBlur={hidePill}
      >
        <span
          aria-hidden
          className="public-nav-pill"
          data-slide={pill.slide}
          style={{ opacity: pill.visible ? 1 : 0, width: pill.width, height: pill.height, transform: `translate(${pill.left}px, ${pill.top}px)` }}
        />
        {PRIMARY_NAV.map(({ to, label }) =>
          to === '/schools' ? (
            <DropdownMenu key={to} modal={false} open={schoolsOpen} onOpenChange={(open) => setPublicOverlay('more', open)}>
              <DropdownMenuTrigger asChild>
                <a
                  href="#schools"
                  role="button"
                  className={pathname.startsWith('/schools') ? 'is-active' : ''}
                  onClick={(event) => event.preventDefault()}
                >
                  {label} <ChevronDown size={14} aria-hidden style={{ display: 'inline', verticalAlign: '-2px' }} />
                </a>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" sideOffset={14} className="min-w-72 chat-glass-panel rounded-2xl p-1.5">
                {schoolLinks.length > 0 ? (
                  <NavMenuLinks links={schoolLinks} />
                ) : (
                  <p className="px-3 py-2 text-sm">Schools will be listed here as they join.</p>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
          <NavLink key={to} to={to} end={to === '/'} className={({ isActive }) => (isActive ? 'is-active' : '')}>
            {label}
          </NavLink>
          ),
        )}
      </nav>
      <div className="public-header-actions">
        <ThemeToggle />
        <Link to="/login" className="public-login">
          Sign in <ArrowUpRight size={16} aria-hidden />
        </Link>
        {/* Replaces .public-nav on small screens; globals.css switches between them. */}
        <DropdownMenu modal={false} open={menuOpen} onOpenChange={(open) => setPublicOverlay('menu', open)}>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="public-menu-toggle" aria-label="Open menu">
              <Menu aria-hidden />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" sideOffset={14} className="public-menu chat-glass-panel rounded-2xl p-1.5">
            <NavMenuLinks links={mobileLinks} />
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  )
}
