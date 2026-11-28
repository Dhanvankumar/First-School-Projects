import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  GraduationCap,
  Heart,
  Mail,
  MessageCircle,
  MapPin,
  Send,
  Sparkles,
  Users,
} from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { BrandMark, BrandName } from '@/components/common/BrandMark'
import { ThemeToggle } from '@/components/common/ThemeToggle'

const EDUCATION_PILLARS = [
  {
    icon: BookOpen,
    number: '01',
    title: 'Learn with clarity',
    description: 'Video lessons and easy-to-follow resources help make every new idea feel within reach.',
  },
  {
    icon: GraduationCap,
    number: '02',
    title: 'Practice with purpose',
    description: 'Classwork and assessments give learners a thoughtful way to build confidence step by step.',
  },
  {
    icon: Users,
    number: '03',
    title: 'Grow together',
    description: 'Teachers and families stay connected around each learner’s progress and potential.',
  },
]

const EVENTS = [
  {
    icon: BookOpen,
    label: 'Learning',
    title: 'Curiosity in the classroom',
    description: 'Make room for questions, discovery and the joy of understanding something new.',
    color: 'bg-[#e9f2ec] text-[#356651]',
  },
  {
    icon: Sparkles,
    label: 'Community',
    title: 'Celebrating our culture',
    description: 'Bring students and families together to share the traditions that make us who we are.',
    color: 'bg-[#f8eee0] text-[#a66723]',
  },
  {
    icon: Heart,
    label: 'Connection',
    title: 'Families and teachers',
    description: 'Create meaningful moments to listen, share progress and support every child.',
    color: 'bg-[#f5e9e7] text-[#a45348]',
  },
]

const GALLERY = [
  {
    image: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/4/47/2022_ganga_digha_ghat.jpg/960px-2022_ganga_digha_ghat.jpg',
    alt: 'The Ganga at Digha Ghat in Patna',
    title: 'The Ganga at Digha Ghat',
    credit: 'Tichkulemishima · CC0',
    source: 'https://commons.wikimedia.org/wiki/File:2022_ganga_digha_ghat.jpg',
  },
  {
    image: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/e/e8/Ganga_Ghat_Walkplace.jpg/960px-Ganga_Ghat_Walkplace.jpg',
    alt: 'Walkway beside the Ganga Ghat in Patna',
    title: 'Along the Ganga Ghat',
    credit: 'Botu Yadav · CC BY-SA 4.0',
    source: 'https://commons.wikimedia.org/wiki/File:Ganga_Ghat_Walkplace.jpg',
  },
  {
    image: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/d/db/The_Evening_View_from_Ghandhi_Ghat_Patna_01.jpg/960px-The_Evening_View_from_Ghandhi_Ghat_Patna_01.jpg',
    alt: 'Evening view of Gandhi Ghat and the Ganga in Patna',
    title: 'Evening at Gandhi Ghat',
    credit: 'AnkitAnand073 · CC BY-SA 4.0',
    source: 'https://commons.wikimedia.org/wiki/File:The_Evening_View_from_Ghandhi_Ghat_Patna_01.jpg',
  },
  {
    image: 'https://appx-content-v2.classx.co.in/paid_course3/2026-11-11-0_48509501604666116.png',
    alt: 'Arun Sir Ganga Ghat – Gyan Ganga course artwork',
    title: 'Gyan Ganga',
    credit: 'Arun Sir Ganga Ghat',
    source: 'https://www.arunsirgangaghat.org/new-courses',
  },
]

const FAQS = [
  {
    question: 'Are the NIT Ghat and Gandhi Maidan classes free?',
    answer: 'Yes. The reported classes at NIT Ghat and Gandhi Maidan are open and free.',
  },
  {
    question: 'What is included in the app and website?',
    answer: 'Students can use video lectures, notes, quizzes and test series for several government exams.',
  },
  {
    question: 'How do I receive help choosing a course?',
    answer: 'Share your target exam, preferred learning mode and preparation stage in the enquiry form.',
  },
]

export function PublicHomePage() {
  const [submitted, setSubmitted] = useState(false)

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSubmitted(true)
  }

  return (
    <main className="public-home">
      <header className="public-header">
        <a href="#home" className="public-brand" aria-label="Arun Sir Ganga Ghaat home">
          <BrandMark className="size-11" />
          <BrandName />
        </a>
        <nav className="public-nav" aria-label="Main navigation">
          <a href="#about">About</a>
          <a href="#education">Education</a>
          <a href="#achievements">Achievements</a>
          <a href="#events">Events</a>
          <a href="#gallery">Gallery</a>
          <a href="#contact">Contact</a>
        </nav>
        <div className="public-header-actions">
          <ThemeToggle />
          <Link to="/login" className="public-login">
            Sign in <ArrowUpRight size={16} aria-hidden />
          </Link>
        </div>
      </header>

      <section id="home" className="public-hero">
        <div className="public-hero-copy">
          <p className="public-eyebrow"><span /> Learning, rooted in community</p>
          <h1>A brighter future begins with <span>one curious mind.</span></h1>
          <p className="public-hero-description">
            At Arun Sir Ganga Ghaat, we believe every learner deserves the encouragement, tools and
            community to find their own way forward.
          </p>
          <div className="public-hero-actions">
            <a href="#education" className="public-button public-button-primary">
              Discover our approach <ArrowRight size={17} aria-hidden />
            </a>
            <a href="#about" className="public-text-link">
              Get to know us <ArrowDown size={16} aria-hidden />
            </a>
          </div>
          <div className="public-hero-note">
            <span className="public-note-icon"><Heart size={16} aria-hidden /></span>
            <p><strong>Every learner matters.</strong><br />Every small step is worth celebrating.</p>
          </div>
        </div>
        <div className="public-hero-art" aria-label="Arun Sir, educator">
          <div className="public-hero-orbit public-hero-orbit-one" />
          <div className="public-hero-orbit public-hero-orbit-two" />
          <div className="public-portrait-wrap">
            <img src="/arun-sir-logo.png" alt="Arun Sir with an open book" className="public-portrait" />
          </div>
          <div className="public-art-tag">
            <span className="public-art-tag-icon"><Sparkles size={17} aria-hidden /></span>
            <span><strong>Learn with purpose</strong><small>Grow with confidence</small></span>
          </div>
          <span className="public-art-spark public-art-spark-one">✳</span>
          <span className="public-art-spark public-art-spark-two">✦</span>
        </div>
        <a href="#about" className="public-scroll-cue" aria-label="Scroll to about section">
          <ArrowDown size={17} aria-hidden />
        </a>
      </section>

      <section id="about" className="public-section public-about">
        <div className="public-about-mark" aria-hidden>
          <span>AK</span>
          <small>Mentor &amp; Educator</small>
        </div>
        <div className="public-about-content">
          <p className="public-eyebrow">About Arun Sir Ganga Ghat</p>
          <h2>From the Ganga ghat<br /><span>to a wider classroom.</span></h2>
          <p>
            Arun Sir Ganga Ghat is a free and low-cost competitive exam mentorship initiative led
            by Arun Kumar, a former civil servant. It began with open-air UPSC and BPSC classes on
            the steps of Patna’s Ganga ghat and now combines community teaching with digital learning.
          </p>
          <p>
            Alongside the ghat, sessions are held near Gandhi Maidan. Students across Bihar can also
            learn through the app and website with video lectures, notes, quizzes and affordable test series.
          </p>
          <div className="public-about-links">
            <a href="https://www.arunsirgangaghat.org/" target="_blank" rel="noreferrer" className="public-text-link">
              Visit the website <ArrowRight size={16} aria-hidden />
            </a>
            <a href="https://play.google.com/store/apps/details?id=com.lyoxfz.tewspm&hl=en_ZA" target="_blank" rel="noreferrer" className="public-text-link">
              Explore the app <ArrowUpRight size={16} aria-hidden />
            </a>
          </div>
        </div>
        <div className="public-about-values">
          <div><span>01</span><strong>NIT Ghat, Patna</strong><small>Open-air UPSC, BPSC and state PCS guidance · Evening, around 6–7 PM · Free</small></div>
          <div><span>02</span><strong>Gandhi Maidan, Gate 2</strong><small>Free government job preparation classes · Reported at 8:00 AM</small></div>
          <div><span>03</span><strong>App &amp; Website</strong><small>Lectures, notes, quizzes and test series · Courses around ₹100–₹101/month</small></div>
        </div>
      </section>

      <section id="education" className="public-section public-education">
        <div className="public-section-heading">
          <div>
            <p className="public-eyebrow">Education that moves with you</p>
            <h2>Make every lesson<br /><span>a step forward.</span></h2>
          </div>
          <p>
            A supportive learning experience brings great teaching, useful resources and a caring
            community together.
          </p>
        </div>
        <div className="public-pillar-grid">
          {EDUCATION_PILLARS.map(({ icon: Icon, number, title, description }) => (
            <article key={number} className="public-pillar-card">
              <div className="public-pillar-top"><span>{number}</span><Icon size={23} aria-hidden /></div>
              <h3>{title}</h3>
              <p>{description}</p>
              <span className="public-card-line" />
            </article>
          ))}
        </div>
      </section>

      <section id="achievements" className="public-achievements">
        <div className="public-achievement-intro">
          <p className="public-eyebrow">The things that count</p>
          <h2>Our proudest achievements<br /><span>are still unfolding.</span></h2>
          <p>
            A question asked. A new skill learned. A family that feels included. The best milestones
            are the ones that help a learner believe in what comes next.
          </p>
          <a href="#contact" className="public-button public-button-light">
            Be part of the journey <ArrowRight size={17} aria-hidden />
          </a>
        </div>
        <div className="public-achievement-list">
          <article>
            <span className="public-achievement-icon"><Sparkles size={20} aria-hidden /></span>
            <div><p>Milestone 01</p><h3>Confidence to keep trying</h3><span>Progress grows when learners feel safe to explore, practise and try again.</span></div>
            <ArrowUpRight size={19} aria-hidden />
          </article>
          <article>
            <span className="public-achievement-icon"><BookOpen size={20} aria-hidden /></span>
            <div><p>Milestone 02</p><h3>Learning that opens doors</h3><span>Useful lessons and resources turn curiosity into skills for life.</span></div>
            <ArrowUpRight size={19} aria-hidden />
          </article>
          <article>
            <span className="public-achievement-icon"><Users size={20} aria-hidden /></span>
            <div><p>Milestone 03</p><h3>A community that shows up</h3><span>Children thrive when teachers and families move forward together.</span></div>
            <ArrowUpRight size={19} aria-hidden />
          </article>
        </div>
      </section>

      <section id="events" className="public-section public-events">
        <div className="public-section-heading">
          <div>
            <p className="public-eyebrow">Learning beyond the classroom</p>
            <h2>Good things happen<br /><span>when we come together.</span></h2>
          </div>
          <p>Make space for discovery, celebration and the conversations that bring our community closer.</p>
        </div>
        <div className="public-event-grid">
          {EVENTS.map(({ icon: Icon, label, title, description, color }) => (
            <article key={title} className="public-event-card">
              <div className={`public-event-icon ${color}`}><Icon size={22} aria-hidden /></div>
              <span className="public-event-label"><CalendarDays size={14} aria-hidden /> {label}</span>
              <h3>{title}</h3>
              <p>{description}</p>
              <a href="#contact" aria-label={`Ask us about ${title}`}><ArrowRight size={18} aria-hidden /></a>
            </article>
          ))}
        </div>
      </section>

      <section id="gallery" className="public-section public-gallery">
        <div className="public-section-heading">
          <div>
            <p className="public-eyebrow">Places and learning</p>
            <h2>A little closer<br /><span>to our Ganga Ghaat.</span></h2>
          </div>
          <p>Explore Patna’s riverfront and the Gyan Ganga learning program. Open an image to visit its source.</p>
        </div>
        <div className="public-gallery-grid">
          {GALLERY.map(({ image, alt, title, credit, source }) => (
            <figure className="public-gallery-card" key={title}>
              <a href={source} target="_blank" rel="noreferrer" aria-label={`${title} — image source and license`}>
                <img src={image} alt={alt} loading="lazy" decoding="async" />
              </a>
              <figcaption className="public-gallery-overlay">
                <strong>{title}</strong>
                <span>{credit}</span>
              </figcaption>
            </figure>
          ))}
        </div>
      </section>

      <section id="contact" className="public-section public-contact">
        <div className="public-contact-copy">
          <p className="public-eyebrow">We’re here to help</p>
          <h2>Questions, ideas<br /><span>or just saying hello?</span></h2>
          <p>We’d love to hear what’s on your mind. Share your question and let’s take it from there.</p>
          <div className="public-faq">
            <div className="public-faq-title"><MessageCircle size={18} aria-hidden /><strong>Quick answers</strong></div>
            {FAQS.map(({ question, answer }) => (
              <details key={question}>
                <summary>{question}<span>+</span></summary>
                <p>{answer}</p>
              </details>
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
            <option>UPSC</option>
            <option>BPSC</option>
            <option>Bihar Police</option>
            <option>Other state exams</option>
          </select>
          <label htmlFor="contact-mode">Preferred study mode</label>
          <select id="contact-mode" name="mode" defaultValue="" required>
            <option value="" disabled>Choose a mode</option>
            <option>In-person classes in Patna</option>
            <option>Online study via app or website</option>
            <option>Combined: in-person and online</option>
          </select>
          <label htmlFor="contact-stage">Current preparation stage</label>
          <select id="contact-stage" name="stage" defaultValue="" required>
            <option value="" disabled>Choose your stage</option>
            <option>Just beginning</option>
            <option>Building fundamentals</option>
            <option>Practising and taking tests</option>
            <option>Preparing for revision or interview</option>
          </select>
          <label htmlFor="contact-topic">What would you like to ask about?</label>
          <select id="contact-topic" name="topic" defaultValue="" required>
            <option value="" disabled>Choose a topic</option>
            <option>Learning and education</option>
            <option>School and events</option>
            <option>Student or parent support</option>
            <option>Something else</option>
          </select>
          <label htmlFor="contact-message">Your message</label>
          <textarea id="contact-message" name="message" rows={3} placeholder="Write your question here…" required />
          <button type="submit" className="public-button public-button-primary">
            Submit enquiry <ArrowRight size={17} aria-hidden />
          </button>
          {submitted && (
            <p role="status" className="public-form-notice">
              <CheckCircle2 size={17} aria-hidden />
              Thanks for reaching out. This preview form isn’t connected to a live inbox, so your message hasn’t been sent.
            </p>
          )}
          <p className="public-form-privacy">Your details stay in this form and are not sent anywhere.</p>
        </form>
      </section>

      <footer className="public-footer">
        <div className="public-footer-contact">
          <p className="public-footer-heading">Get in touch</p>
          <h2>Arun Sir Ganga Ghaat</h2>
          <div className="public-footer-details">
            <a href="#about">
              <span className="public-footer-icon"><MapPin size={18} aria-hidden /></span>
              NIT Ghat, Patna, Bihar - 800006
            </a>
            <a href="#education">
              <span className="public-footer-icon"><MapPin size={18} aria-hidden /></span>
              Gandhi Maidan, Gate 2, Patna
            </a>
            <a href="https://www.arunsirgangaghat.org/" target="_blank" rel="noreferrer">
              <span className="public-footer-icon"><Mail size={18} aria-hidden /></span>
              arunsirgangaghat.org
            </a>
          </div>
        </div>

        <div className="public-footer-actions">
          <BrandMark className="public-footer-mark" />
          <p>Learning with purpose, inspired by the Ganga</p>
          <div className="public-footer-buttons">
            <a
              href="https://play.google.com/store/apps/details?id=com.lyoxfz.tewspm&hl=en_ZA"
              target="_blank"
              rel="noreferrer"
              className="public-footer-button"
            >
              Explore app
            </a>
            <a href="#contact" className="public-footer-button">Ask a question</a>
          </div>
          <div className="public-footer-social" aria-label="Social media platforms">
            <a className="public-footer-social-instagram" href="https://www.instagram.com/" target="_blank" rel="noreferrer" aria-label="Instagram">
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="url(#instagram-gradient)" strokeWidth="2" aria-hidden="true">
                <defs>
                  <linearGradient id="instagram-gradient" x1="0%" y1="100%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#feda75" />
                    <stop offset="50%" stopColor="#d62976" />
                    <stop offset="100%" stopColor="#4f5bd5" />
                  </linearGradient>
                </defs>
                <rect x="3" y="3" width="18" height="18" rx="5" />
                <circle cx="12" cy="12" r="4" />
                <circle cx="17.5" cy="6.5" r="0.75" fill="#d62976" stroke="none" />
              </svg>
            </a>
            <a className="public-footer-social-facebook" href="https://www.facebook.com/" target="_blank" rel="noreferrer" aria-label="Facebook">
              <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true">
                <path d="M13.5 21v-8h2.7l.4-3h-3.1V8.1c0-.9.3-1.5 1.6-1.5h1.7V3.9c-.3 0-1.3-.1-2.5-.1-2.5 0-4.2 1.5-4.2 4.3V10H7.3v3h2.8v8h3.4z" />
              </svg>
            </a>
            <a className="public-footer-social-youtube" href="https://www.youtube.com/watch?v=f7BBiBO32yg" target="_blank" rel="noreferrer" aria-label="YouTube">
              <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true">
                <path d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.6 12 3.6 12 3.6s-7.5 0-9.4.5A3 3 0 0 0 .5 6.2 31 31 0 0 0 0 12a31 31 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.5 9.4.5 9.4.5s7.5 0 9.4-.5a3 3 0 0 0 2.1-2.1A31 31 0 0 0 24 12a31 31 0 0 0-.5-5.8ZM9.6 15.6V8.4l6.3 3.6-6.3 3.6Z" />
              </svg>
            </a>
          </div>
        </div>

        <div className="public-footer-bottom">
          <span className="public-copyright">© {new Date().getFullYear()} Arun Sir Ganga Ghaat</span>
          <Link to="/login">Admin</Link>
        </div>
      </footer>
    </main>
  )
}
