import { CheckCircle2, ExternalLink, MapPin, Send } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { PageIntro } from '../components/PageIntro'
import { FAQS } from '../data/faqs'

const maps = (query: string) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`

export function ContactPage() {
  const [submitted, setSubmitted] = useState(false)

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSubmitted(true)
  }

  return (
    <section className="public-section public-page public-contact">
      <div className="public-contact-copy">
        <PageIntro eyebrow="We’re here to help" title="Questions, ideas" accent="or just saying hello?" />
        <div className="public-list" style={{ marginBottom: '2rem' }}>
          <a className="public-text-link" href={maps('NIT Ghat Patna Bihar 800006')} target="_blank" rel="noreferrer">
            <MapPin size={16} aria-hidden /> NIT Ghat, Patna, Bihar - 800006 <ExternalLink size={14} aria-hidden />
          </a>
          <a className="public-text-link" href={maps('Gandhi Maidan Gate 2 Patna')} target="_blank" rel="noreferrer">
            <MapPin size={16} aria-hidden /> Gandhi Maidan, Gate 2, Patna <ExternalLink size={14} aria-hidden />
          </a>
        </div>
        <div className="public-faq">
          <div className="public-faq-title"><strong>Quick answers</strong></div>
          {FAQS.slice(0, 3).map(({ question, answer }) => (
            <details key={question}><summary>{question}<span>+</span></summary><p>{answer}</p></details>
          ))}
        </div>
      </div>
      <form className="public-contact-form" onSubmit={handleSubmit}>
        <div className="public-form-heading">
          <span className="public-form-icon"><Send size={19} aria-hidden /></span>
          <div><h3>Send us a message</h3><p>We’ll be glad to hear from you.</p></div>
        </div>
        <label htmlFor="contact-name">Your name</label>
        <input id="contact-name" name="name" autoComplete="name" placeholder="e.g. Riya Sharma" required />
        <label htmlFor="contact-email">Email address</label>
        <input id="contact-email" name="email" type="email" autoComplete="email" placeholder="you@example.com" required />
        <label htmlFor="contact-exam">Exam you are targeting</label>
        <select id="contact-exam" name="exam" defaultValue="" required>
          <option value="" disabled>Choose an exam</option>
          <option>UPSC</option><option>BPSC</option><option>Bihar Police</option><option>Other state exams</option>
        </select>
        <label htmlFor="contact-mode">Preferred study mode</label>
        <select id="contact-mode" name="mode" defaultValue="" required>
          <option value="" disabled>Choose a mode</option>
          <option>In-person classes in Patna</option><option>Online study via app or website</option><option>Combined: in-person and online</option>
        </select>
        <label htmlFor="contact-message">Your message</label>
        <textarea id="contact-message" name="message" rows={3} placeholder="Write your question here…" required />
        <button type="submit" className="public-button public-button-primary">Submit enquiry</button>
        {submitted && (
          <p role="status" className="public-form-notice">
            <CheckCircle2 size={17} aria-hidden />
            Thanks for reaching out. This form isn’t connected to a live inbox yet, so your message hasn’t been sent.
          </p>
        )}
        <p className="public-form-privacy">Your details stay in this form and are not sent anywhere.</p>
      </form>
    </section>
  )
}
