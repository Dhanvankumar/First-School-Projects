import { BookOpen, Sparkles, Users } from 'lucide-react'
import { PageIntro } from '../components/PageIntro'

const ITEMS = [
  { icon: Sparkles, kicker: 'Career', title: 'Former IAS officer', text: 'A background in public service now informs his mentoring of civil-service aspirants.' },
  { icon: BookOpen, kicker: 'Community mentorship', title: 'Free classes in Patna', text: 'Open-air guidance at NIT Ghat and community classes near Gandhi Maidan.' },
  { icon: Users, kicker: 'Learning access', title: 'Digital resources for students', text: 'The app and website provide classes, notes, quizzes and exam practice resources.' },
]

export function AchievementsPage() {
  return (
    <section className="public-section public-page">
      <PageIntro eyebrow="A career in service" title="Experience that helps" accent="learners move forward." />
      <div className="public-event-grid">
        {ITEMS.map(({ icon: Icon, kicker, title, text }) => (
          <article key={title} className="public-event-card">
            <div className="public-event-icon bg-[#26364d] text-[#dce6f4]"><Icon size={22} aria-hidden /></div>
            <span className="public-event-label">{kicker}</span>
            <h3>{title}</h3>
            <p>{text}</p>
          </article>
        ))}
      </div>
      <p className="public-school-note">Student results and awards will be listed here once the institution verifies them.</p>
    </section>
  )
}
