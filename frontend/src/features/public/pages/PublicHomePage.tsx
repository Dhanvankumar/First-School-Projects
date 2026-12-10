import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Building2,
  CalendarDays,
  CheckCircle2,
  Heart,
  Image as ImageIcon,
  Laptop,
  Mail,
  Menu,
  MessageCircle,
  MapPin,
  Send,
  Sparkles,
  Users,
} from 'lucide-react'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { BrandMark, BrandName } from '@/components/common/BrandMark'
import { ThemeToggle } from '@/components/common/ThemeToggle'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { COURSE_CATALOG } from '@/features/courses/data/courseCatalog'
import { useUiStore } from '@/store/uiStore'
import { NavMenuLinks } from '../components/NavMenuLinks'
import { PageWave } from '../components/PageWave'

const NAV_LINKS = [
  { href: '#about', label: 'About' },
  { href: '#school-management', label: 'Schools' },
  { href: '#courses', label: 'Courses' },
  { href: '#achievements', label: 'Achievements' },
  { href: '#events', label: 'Events' },
  { href: '#gallery', label: 'Gallery' },
  { href: '#contact', label: 'Contact' },
]

const SCHOOL_EXAMPLES = [
  { name: 'Ganga Ghaat Mini School, Hajipur', location: 'Vaishali, Bihar' },
  { name: 'Ganga Ghaat Mini School, Patna City', location: 'Patna, Bihar' },
  { name: 'Ganga Ghaat Mini School, Danapur', location: 'Patna, Bihar' },
]

const EVENTS = [
  {
    icon: BookOpen,
    label: 'Learning',
    title: 'Curiosity in the classroom',
    description: 'Make room for questions, discovery and the joy of understanding something new.',
    color: 'bg-[#dce6f4] text-[#26364d] dark:bg-[#242628] dark:text-[#ececec]',
  },
  {
    icon: Sparkles,
    label: 'Community',
    title: 'Celebrating our culture',
    description: 'Bring students and families together to share the traditions that make us who we are.',
    color: 'bg-[#26364d] text-[#dce6f4]',
  },
  {
    icon: Heart,
    label: 'Connection',
    title: 'Families and teachers',
    description: 'Create meaningful moments to listen, share progress and support every child.',
    color: 'bg-[#26364d] text-[#b9c5d6]',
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
    image: '/gangaghat-learning.png',
    alt: 'Arun Sir addressing students at Ganga Ghat',
    title: 'Learning at Ganga Ghat',
    credit: 'Gyan Ganga learning program',
    source: '/gangaghat-learning.png',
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
  const aboutMarkRef = useRef<HTMLDivElement>(null)
  const menuOpen = useUiStore((s) => s.publicOverlay === 'menu')
  const setPublicOverlay = useUiStore((s) => s.setPublicOverlay)

  // Leaving the page with the menu open must not reopen it on return.
  useEffect(() => () => setPublicOverlay('menu', false), [setPublicOverlay])

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSubmitted(true)
  }

  return (
    <main className="public-home">
      <PageWave origin={aboutMarkRef} />
      <header className="public-header">
        <a href="#home" className="public-brand" aria-label="Arun Sir Ganga Ghaat home">
          <BrandMark className="size-11" />
          <BrandName />
        </a>
        <nav className="public-nav" aria-label="Main navigation">
          {NAV_LINKS.map(({ href, label }) => (
            <a key={href} href={href}>{label}</a>
          ))}
        </nav>
        <div className="public-header-actions">
          <ThemeToggle />
          <Link to="/login" className="public-login">
            Sign in <ArrowUpRight size={16} aria-hidden />
          </Link>
          {/* Replaces .public-nav on small screens; globals.css switches between them. */}
          <DropdownMenu modal={false} open={menuOpen} onOpenChange={(open) => setPublicOverlay('menu', open)}>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="public-menu-toggle" aria-label="Open menu">
                <Menu aria-hidden />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" sideOffset={14} className="public-menu chat-glass-panel rounded-2xl p-1.5">
              <NavMenuLinks links={NAV_LINKS} />
            </DropdownMenuContent>
          </DropdownMenu>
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
            <a href="#about" className="public-button public-button-primary">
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
            <img src="/arun-sir-hero.png" alt="Arun Sir holding a microphone" className="public-portrait" />
          </div>
          <a
            href="https://www.google.com/search?q=Arun+Kumar+Arun+Sir+Ganga+Ghaat+Patna"
            target="_blank"
            rel="noopener noreferrer"
            className="public-art-tag"
            aria-label="Search Google for Arun Kumar, Arun Sir"
          >
            <span className="public-art-tag-icon"><Sparkles size={17} aria-hidden /></span>
            <span><strong>Arun Kumar</strong><small>Former IAS · Educator</small></span>
          </a>
          <span className="public-art-spark public-art-spark-one">✳</span>
          <span className="public-art-spark public-art-spark-two">✦</span>
        </div>
        <a href="#about" className="public-scroll-cue" aria-label="Scroll to about section">
          <ArrowDown size={17} aria-hidden />
        </a>
      </section>

      <section id="about" className="public-section public-about">
        <div ref={aboutMarkRef} className="public-about-mark" aria-hidden>
          <span>AK</span>
          <small>Mentor &amp; Educator</small>
        </div>
        <div className="public-about-content">
          <p className="public-eyebrow">Former IAS Officer · Mentor &amp; Educator</p>
          <h2>A teacher shaped by<br /><span>public service.</span></h2>
          <p>
            Arun Kumar is a former IAS officer and educator who mentors aspirants preparing for
            UPSC, BPSC and state PCS examinations.
          </p>
          <p>
            His work brings free, open-air guidance at NIT Ghat and community classes near Gandhi
            Maidan in Patna, and extends learning through the Arun Sir Ganga Ghaat app and website.
          </p>
          <div className="public-about-links">
            <a
              href="https://www.google.com/search?q=Arun+Kumar+Arun+Sir+Ganga+Ghaat+Patna"
              target="_blank"
              rel="noopener noreferrer"
              className="public-text-link"
            >
              Learn more about Arun Sir on Google <ArrowUpRight size={16} aria-hidden />
            </a>
            <a href="https://www.arunsirgangaghat.org/" target="_blank" rel="noreferrer" className="public-text-link">
              Visit the website <ArrowRight size={16} aria-hidden />
            </a>
            <a href="https://play.google.com/store/apps/details?id=com.lyoxfz.tewspm&hl=en_ZA" target="_blank" rel="noreferrer" className="public-text-link">
              Explore the app <ArrowUpRight size={16} aria-hidden />
            </a>
          </div>
        </div>
        <div className="public-about-values">
          <div><span>01</span><strong>Free mentorship</strong><small>Open-air UPSC, BPSC and state PCS guidance at NIT Ghat, Patna</small></div>
          <div><span>02</span><strong>Community classes</strong><small>Free government-exam guidance near Gandhi Maidan, Gate 2</small></div>
          <div><span>03</span><strong>Digital learning</strong><small>Classes, notes, quizzes and exam practice through the app and website</small></div>
        </div>
      </section>

      <section id="school-management" className="public-section public-school-management">
        <div className="public-section-heading">
          <div>
            <p className="public-eyebrow">School Management System</p>
            <h2>One platform for<br /><span>every school.</span></h2>
          </div>
          <p>
            Bring classes, teachers and school operations together in one place. Here are a few
            example schools in the Ganga Ghaat network.
          </p>
        </div>
        <div className="public-school-grid">
          {SCHOOL_EXAMPLES.map(({ name, location }, index) => (
            <article key={name} className="public-school-card">
              <div className="public-school-card-top">
                <span className="public-school-card-icon"><Building2 size={21} aria-hidden /></span>
                <span className="public-school-card-label">Example school {String(index + 1).padStart(2, '0')}</span>
              </div>
              <h3>{name}</h3>
              <p className="public-school-location"><MapPin size={15} aria-hidden />{location}</p>
            </article>
          ))}
        </div>
        <p className="public-school-note">Example names for illustration; replace with confirmed partner schools.</p>
      </section>

      <section id="courses" className="public-section public-courses">
        <div className="public-section-heading">
          <div>
            <p className="public-eyebrow">Courses offered</p>
            <h2>Find your next step.<br /><span>Prepare with purpose.</span></h2>
          </div>
          <p>
            Get free daily competitive-exam mentorship in Patna, with additional courses available
            online and through the app.
          </p>
        </div>
        <div className="public-course-feature">
          <div className="public-course-feature-icon"><MapPin size={22} aria-hidden /></div>
          <div>
            <span className="public-course-kicker">Mentorship</span>
            <h3>Free daily guidance in Patna</h3>
            <p>Learn with a community of aspirants and get support as you prepare for your target exam.</p>
          </div>
          <div className="public-course-mode">
            <Laptop size={18} aria-hidden />
            <span>Online &amp; app-based courses</span>
          </div>
        </div>
        <div className="public-course-list-heading">
          <h3>Prepare for exams including</h3>
          <span>Choose a path that fits your goal</span>
        </div>
        <ul className="public-course-grid">
          {COURSE_CATALOG.map((course, index) => (
            <li key={course.id}>
              <Link className="public-course-card" to={`/courses/${course.id}`} aria-label={`Explore ${course.title} course`}>
                <span className="public-course-image" aria-hidden="true">
                  <span className="public-course-image-placeholder">
                    <ImageIcon size={28} strokeWidth={1.5} />
                    <span>{course.category}</span>
                  </span>
                </span>
                <span className="public-course-card-content">
                  <span className="public-course-number">{String(index + 1).padStart(2, '0')}</span>
                  <span className="public-course-card-title">{course.title}</span>
                  <ArrowUpRight size={16} aria-hidden />
                </span>
              </Link>
            </li>
          ))}
        </ul>
        <a href="#contact" className="public-button public-button-primary public-courses-cta">
          Ask about a course <ArrowRight size={17} aria-hidden />
        </a>
      </section>

      <section id="achievements" className="public-achievements">
        <div className="public-achievement-intro">
          <p className="public-eyebrow">A career in service</p>
          <h2>Experience that helps<br /><span>learners move forward.</span></h2>
          <p>
            Arun Sir’s work brings public-service experience into accessible exam guidance,
            community teaching and digital learning resources.
          </p>
          <a href="#courses" className="public-button public-button-light">
            Explore learning resources <ArrowRight size={17} aria-hidden />
          </a>
        </div>
        <div className="public-achievement-list">
          <article>
            <span className="public-achievement-icon"><Sparkles size={20} aria-hidden /></span>
            <div><p>Career</p><h3>Former IAS officer</h3><span>A background in public service now informs his mentoring of civil-service aspirants.</span></div>
            <ArrowUpRight size={19} aria-hidden />
          </article>
          <article>
            <span className="public-achievement-icon"><BookOpen size={20} aria-hidden /></span>
            <div><p>Community mentorship</p><h3>Free classes in Patna</h3><span>Open-air guidance at NIT Ghat and community classes near Gandhi Maidan.</span></div>
            <ArrowUpRight size={19} aria-hidden />
          </article>
          <article>
            <span className="public-achievement-icon"><Users size={20} aria-hidden /></span>
            <div><p>Learning access</p><h3>Digital resources for students</h3><span>The app and website provide classes, notes, quizzes and exam practice resources.</span></div>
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
            <a href="#about">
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
                    <stop offset="0%" stopColor="#dce6f4" />
                    <stop offset="50%" stopColor="#aebccd" />
                    <stop offset="100%" stopColor="#526176" />
                  </linearGradient>
                </defs>
                <rect x="3" y="3" width="18" height="18" rx="5" />
                <circle cx="12" cy="12" r="4" />
                <circle cx="17.5" cy="6.5" r="0.75" fill="#aebccd" stroke="none" />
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
