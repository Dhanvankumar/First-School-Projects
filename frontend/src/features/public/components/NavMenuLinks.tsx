import { useRef, useState, type FocusEvent } from 'react'
import { Link } from 'react-router'
import { DropdownMenuItem } from '@/components/ui/dropdown-menu'
import { cn } from '@/utils/cn'

interface Highlight {
  top: number
  height: number
  visible: boolean
  /** Glide from the previous link; false on first show, where it only fades in. */
  slide: boolean
}

/** Links of the hamburger menu, with one highlight that glides to the active link. */
export function NavMenuLinks({ links }: { links: ReadonlyArray<{ to: string; label: string }> }) {
  const [highlight, setHighlight] = useState<Highlight>({ top: 0, height: 0, visible: false, slide: false })
  const hideTimer = useRef<number | undefined>(undefined)

  // Radix focuses the link under the pointer or arrow keys, so focus covers both.
  function handleFocus(event: FocusEvent<HTMLDivElement>) {
    const link = event.target.closest<HTMLElement>('[role="menuitem"]')
    if (!link) return
    window.clearTimeout(hideTimer.current)
    const { offsetTop: top, offsetHeight: height } = link
    setHighlight((current) => ({ top, height, visible: true, slide: current.visible }))
  }

  // Between two links focus briefly returns to the menu; wait before treating that as leaving.
  function handleBlur() {
    window.clearTimeout(hideTimer.current)
    hideTimer.current = window.setTimeout(
      () => setHighlight((current) => ({ ...current, visible: false })),
      80,
    )
  }

  return (
    <div className="relative" onFocus={handleFocus} onBlur={handleBlur}>
      <span
        aria-hidden
        className={cn(
          'pointer-events-none absolute inset-x-0 top-0 rounded-xl bg-[#26364d] duration-250 dark:ring-1 dark:ring-white/20 dark:ring-inset ease-out',
          highlight.slide ? 'transition-[transform,opacity]' : 'transition-opacity',
          highlight.visible ? 'opacity-100' : 'opacity-0',
        )}
        style={{ height: highlight.height, transform: `translateY(${highlight.top}px)` }}
      />
      {links.map(({ to, label }) => (
        <DropdownMenuItem
          key={to}
          asChild
          className="rounded-xl px-3 py-2.5 font-semibold transition-colors duration-200 data-[highlighted]:bg-transparent data-[highlighted]:text-white"
        >
          <Link to={to}>{label}</Link>
        </DropdownMenuItem>
      ))}
    </div>
  )
}
