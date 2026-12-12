import { Link } from 'react-router'
import { PageIntro } from '../components/PageIntro'
import { FAQS } from '../data/faqs'

export function FaqsPage() {
  return (
    <section className="public-section public-page public-contact" style={{ display: 'block' }}>
      <PageIntro eyebrow="Help & support" title="Quick answers," accent="when you need them." />
      <div className="public-faq" style={{ maxWidth: 760 }}>
        {FAQS.map(({ question, answer }) => (
          <details key={question}>
            <summary>{question}<span>+</span></summary>
            <p>{answer}</p>
          </details>
        ))}
      </div>
      <p className="public-school-note">Still stuck? <Link to="/contact" className="public-text-link">Send us a message</Link></p>
    </section>
  )
}
