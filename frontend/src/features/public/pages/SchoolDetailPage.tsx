import { ArrowLeft, Mail, MapPin, Phone } from 'lucide-react'
import { Link, useParams } from 'react-router'
import { EmptyState, PageIntro } from '../components/PageIntro'
import { schoolThemeStyle } from '@/utils/schoolTheme'
import { usePublicSchools } from '../hooks/usePublicData'

export function SchoolDetailPage() {
  const { schoolId } = useParams()
  const { data, isPending, isError } = usePublicSchools()
  const school = data?.find((s) => s.id === schoolId)

  return (
    <section className="public-section public-page">
      <Link to="/" className="public-text-link"><ArrowLeft size={16} aria-hidden /> Home</Link>
      <br /><br />
      {isPending && <p role="status">Loading…</p>}
      {isError && <EmptyState title="Could not load this school">Please try again shortly.</EmptyState>}
      {!isPending && !isError && !school && (
        <EmptyState title="School not found">It may not be active in the network any more.</EmptyState>
      )}
      {school && (
        <div style={schoolThemeStyle(school.theme, school.id)}>
          <span className="public-school-banner" aria-hidden />
          <PageIntro eyebrow={`${school.board} · ${school.city}`} title={school.name} accent={school.district} />
          {school.tagline && <p className="public-school-note" style={{ fontWeight: 600 }}>{school.tagline}</p>}
          {school.about && <p style={{ maxWidth: 720, whiteSpace: 'pre-line', lineHeight: 1.7, marginBottom: '1.5rem' }}>{school.about}</p>}
          <div className="public-list" style={{ maxWidth: 560 }}>
            <p className="public-school-location"><MapPin size={15} aria-hidden />{school.city}, {school.district}, {school.state}</p>
            <p className="public-school-location"><Phone size={15} aria-hidden /><a href={`tel:${school.phone}`}>{school.phone}</a></p>
            <p className="public-school-location"><Mail size={15} aria-hidden /><a href={`mailto:${school.email}`}>{school.email}</a></p>
          </div>
        </div>
      )}
    </section>
  )
}
