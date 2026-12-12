import { Building2, LogIn, MapPin } from 'lucide-react'
import { Link } from 'react-router'
import { schoolThemeStyle } from '@/utils/schoolTheme'
import type { PublicSchool } from '../types'

const initials = (name: string) =>
  name.replace(/mini school|ganga ghaat/gi, '').split(/[\s,]+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase() || name[0]!

/** Home page showcase: a few schools, each in its own colours, with a door into that school's admin area. */
export function FeaturedSchools({ schools }: { schools: PublicSchool[] }) {
  return (
    <section id="school-management" className="public-section public-featured-schools">
      <div className="public-section-heading">
        <div>
          <p className="public-eyebrow">Our schools</p>
          <h2>Every school,<br /><span>its own home.</span></h2>
        </div>
        <p>
          Each school in the Ganga Ghaat network keeps its own classes, notices and events. School teams sign in to
          manage their school's website content.
        </p>
      </div>

      {schools.length === 0 ? (
        <p className="public-school-note">Partner schools will be listed here as they join the network.</p>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
          {schools.map((school) => (
            <article
              key={school.id}
              style={schoolThemeStyle(school.theme, school.id)}
              className="group relative flex flex-col overflow-hidden rounded-3xl border border-[var(--public-line)] bg-[var(--public-section-surface)] shadow-sm transition duration-200 hover:-translate-y-1.5 hover:shadow-xl"
            >
              <div
                className="relative flex h-40 items-end justify-between overflow-hidden p-5 text-white"
                style={{ background: 'linear-gradient(135deg, var(--school-from), var(--school-to))' }}
              >
                <span className="pointer-events-none absolute -top-10 -right-8 size-40 rounded-full bg-white/20" aria-hidden />
                <span className="pointer-events-none absolute -bottom-14 left-10 size-36 rounded-full bg-black/10" aria-hidden />
                <span className="relative flex size-16 items-center justify-center rounded-2xl bg-white/25 text-2xl font-extrabold backdrop-blur-sm" aria-hidden>
                  {initials(school.name)}
                </span>
                <span className="relative rounded-full bg-white/25 px-3 py-1 text-xs font-bold tracking-widest uppercase backdrop-blur-sm">
                  {school.board}
                </span>
              </div>

              <div className="flex flex-1 flex-col p-6">
                <h3 className="text-xl font-bold text-[var(--public-ink)]">{school.name}</h3>
                <p className="mt-1 flex items-center gap-1.5 text-sm text-[var(--public-muted)]">
                  <MapPin size={15} aria-hidden /> {school.city}, {school.state}
                </p>
                <p className="mt-3 flex-1 text-sm leading-relaxed text-[var(--public-muted)]">
                  {school.tagline ?? 'Part of the Ganga Ghaat network of community schools.'}
                </p>
                <div className="mt-6 flex flex-wrap gap-3">
                  <Link
                    to={`/schools/${school.id}/admin`}
                    className="inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:brightness-110"
                    style={{ background: 'linear-gradient(135deg, var(--school-from), var(--school-to))' }}
                  >
                    <LogIn size={16} aria-hidden /> Manage content
                  </Link>
                  <Link
                    to={`/schools/${school.id}`}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[var(--public-line)] px-5 py-2.5 text-sm font-semibold text-[var(--school-accent)] transition hover:border-[var(--school-accent)]"
                  >
                    <Building2 size={16} aria-hidden /> View school
                  </Link>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

    </section>
  )
}
