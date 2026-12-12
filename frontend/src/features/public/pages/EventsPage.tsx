import { CalendarDays, MapPin } from 'lucide-react'
import { PageIntro } from '../components/PageIntro'
import { QueryState } from '../components/QueryState'
import { usePublicEvents } from '../hooks/usePublicData'

const fmt = (iso: string) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })

export function EventsPage() {
  const query = usePublicEvents()
  const today = new Date().toISOString().slice(0, 10)

  return (
    <section className="public-section public-page">
      <PageIntro eyebrow="Learning beyond the classroom" title="Good things happen" accent="when we come together." />
      <QueryState query={query} empty={{ title: 'No events scheduled', text: 'Upcoming and past events will be listed here.' }}>
        {(events) => {
          const upcoming = events.filter((e) => (e.endsOn ?? e.startsOn) >= today).reverse()
          const past = events.filter((e) => (e.endsOn ?? e.startsOn) < today)
          const renderList = (list: typeof events) => (
            <div className="public-event-grid">
              {list.map((e) => (
                <article key={e.id} className="public-event-card">
                  <span className="public-event-label">
                    <CalendarDays size={14} aria-hidden /> {fmt(e.startsOn)}{e.endsOn ? ` – ${fmt(e.endsOn)}` : ''}
                  </span>
                  <h3>{e.title}</h3>
                  <p>{e.description}</p>
                  {(e.location || e.schoolName) && (
                    <p className="public-card-meta"><MapPin size={13} aria-hidden /> {[e.location, e.schoolName].filter(Boolean).join(' · ')}</p>
                  )}
                </article>
              ))}
            </div>
          )
          return (
            <>
              <h2 style={{ fontSize: '1.3rem', margin: '0 0 1rem' }}>Upcoming events</h2>
              {upcoming.length ? renderList(upcoming) : <p className="public-school-note">No upcoming events right now.</p>}
              {past.length > 0 && (
                <>
                  <h2 style={{ fontSize: '1.3rem', margin: '2.5rem 0 1rem' }}>Past events</h2>
                  {renderList(past)}
                </>
              )}
            </>
          )
        }}
      </QueryState>
    </section>
  )
}
