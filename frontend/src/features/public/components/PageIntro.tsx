import type { ReactNode } from 'react'

/** Page title block that reuses the home page's section-heading styling. */
export function PageIntro({ eyebrow, title, accent, children }: {
  eyebrow: string
  title: string
  accent: string
  children?: ReactNode
}) {
  return (
    <div className="public-section-heading">
      <div>
        <p className="public-eyebrow">{eyebrow}</p>
        <h1 className="public-page-title">{title}<br /><span>{accent}</span></h1>
      </div>
      {children && <p>{children}</p>}
    </div>
  )
}

export function EmptyState({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="public-empty">
      <h3>{title}</h3>
      <p>{children}</p>
    </div>
  )
}
