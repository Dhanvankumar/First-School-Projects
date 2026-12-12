import { useState } from 'react'
import { PageIntro } from '../components/PageIntro'
import { QueryState } from '../components/QueryState'
import { usePublicNotices } from '../hooks/usePublicData'
import { NOTICE_CATEGORY_LABEL, type NoticeCategory } from '../types'

export function NoticesPage() {
  const [category, setCategory] = useState<NoticeCategory | ''>('')
  const query = usePublicNotices(category || undefined)

  return (
    <section className="public-section public-page">
      <PageIntro eyebrow="Notice board" title="Stay up to date" accent="with every notice.">
        Institution announcements, academic circulars and examination updates.
      </PageIntro>
      <div className="public-filters">
        <select aria-label="Filter by category" value={category} onChange={(e) => setCategory(e.target.value as NoticeCategory | '')}>
          <option value="">All categories</option>
          {(Object.keys(NOTICE_CATEGORY_LABEL) as NoticeCategory[]).map((key) => (
            <option key={key} value={key}>{NOTICE_CATEGORY_LABEL[key]}</option>
          ))}
        </select>
      </div>
      <QueryState query={query} empty={{ title: 'No notices yet', text: 'New notices will be published here.' }}>
        {(notices) => (
          <div className="public-list">
            {notices.map((n) => (
              <article key={n.id} className="public-school-card">
                <div className="public-school-card-top">
                  <span className="public-school-card-label">{NOTICE_CATEGORY_LABEL[n.category]}</span>
                  <span className="public-school-card-label">
                    {new Date(n.publishedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                  </span>
                </div>
                <h3>{n.title}</h3>
                <p className="public-card-meta" style={{ whiteSpace: 'pre-line' }}>{n.body}</p>
                {n.schoolName && <p className="public-card-meta">For {n.schoolName}</p>}
              </article>
            ))}
          </div>
        )}
      </QueryState>
    </section>
  )
}
