import { ChevronRight } from 'lucide-react'
import { Link, useMatches } from 'react-router'

export interface RouteHandle {
  crumb?: string
}

/** Dynamic breadcrumbs from each matched route's `handle.crumb`. */
export function Breadcrumbs() {
  const matches = useMatches()
  const crumbs = matches
    .map((m) => ({ path: m.pathname, crumb: (m.handle as RouteHandle | undefined)?.crumb }))
    .filter((m): m is { path: string; crumb: string } => Boolean(m.crumb))

  if (crumbs.length === 0) return null

  return (
    <nav aria-label="Breadcrumb" className="min-w-0">
      <ol className="flex items-center gap-1 text-sm text-muted-foreground">
        {crumbs.map((c, i) => {
          const last = i === crumbs.length - 1
          return (
            <li key={`${c.path}-${c.crumb}`} className="flex min-w-0 items-center gap-1">
              {i > 0 && <ChevronRight className="size-3.5 shrink-0" aria-hidden />}
              {last ? (
                <span aria-current="page" className="truncate font-medium text-foreground">
                  {c.crumb}
                </span>
              ) : (
                <Link to={c.path} className="truncate hover:text-foreground">
                  {c.crumb}
                </Link>
              )}
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
