import { ArrowRight, ArrowUpRight } from 'lucide-react'
import { Link } from 'react-router'
import { APP_URL, SITE_URL } from '../data/nav'
import { PageIntro } from '../components/PageIntro'

const GOOGLE = 'https://www.google.com/search?q=Arun+Kumar+Arun+Sir+Ganga+Ghaat+Patna'

export function AboutPage() {
  return (
    <section className="public-section public-page">
      <PageIntro eyebrow="Former IAS Officer · Mentor & Educator" title="A teacher shaped by" accent="public service.">
        Learn who is behind Arun Sir Ganga Ghaat and how the network of schools and learners is supported.
      </PageIntro>
      <div className="public-two-col">
        <div className="public-prose">
          <p>
            Arun Kumar is a former IAS officer and educator who mentors aspirants preparing for UPSC, BPSC and state
            PCS examinations.
          </p>
          <p>
            His work brings free, open-air guidance at NIT Ghat and community classes near Gandhi Maidan in Patna, and
            extends learning through the Arun Sir Ganga Ghaat app and website.
          </p>
          <h3>One institution, many schools</h3>
          <p>
            This platform lets the central institution run a network of independent schools. Each school manages its own
            students, teachers and classes, while the institution shares learning content and keeps an overview of the
            whole network.
          </p>
          <div className="public-about-links">
            <a href={GOOGLE} target="_blank" rel="noopener noreferrer" className="public-text-link">
              Learn more about Arun Sir on Google <ArrowUpRight size={16} aria-hidden />
            </a>
            <a href={SITE_URL} target="_blank" rel="noreferrer" className="public-text-link">
              Visit the website <ArrowRight size={16} aria-hidden />
            </a>
            <a href={APP_URL} target="_blank" rel="noreferrer" className="public-text-link">
              Explore the app <ArrowUpRight size={16} aria-hidden />
            </a>
          </div>
        </div>
        <div className="public-about-values" style={{ display: 'grid', gap: '1rem' }}>
          <div><span>01</span><strong>Free mentorship</strong><small>Open-air UPSC, BPSC and state PCS guidance at NIT Ghat, Patna</small></div>
          <div><span>02</span><strong>Community classes</strong><small>Free government-exam guidance near Gandhi Maidan, Gate 2</small></div>
          <div><span>03</span><strong>Digital learning</strong><small>Classes, notes, quizzes and exam practice through the app and website</small></div>
        </div>
      </div>
      <p className="public-school-note">
        The institution's history, vision, objectives and leadership will be added here once they are confirmed by the
        institution. <Link to="/contact" className="public-text-link">Contact us</Link>
      </p>
    </section>
  )
}
