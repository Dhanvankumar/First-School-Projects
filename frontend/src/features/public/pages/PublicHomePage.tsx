import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  Heart,
  Image as ImageIcon,
  Laptop,
  MessageCircle,
  MapPin,
  Send,
  Sparkles,
  Users,
} from 'lucide-react'
import { useRef, useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { COURSE_CATALOG } from '@/features/courses/data/courseCatalog'
import { PublicFooter } from '../components/PublicFooter'
import { PublicHeader } from '../components/PublicHeader'
import { PageWave } from '../components/PageWave'
import { FeaturedSchools } from '../components/FeaturedSchools'
import { usePublicSchools } from '../hooks/usePublicData'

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
  const schools = usePublicSchools().data ?? []
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSubmitted(true)
  }

  return (
    <main className="public-home">
      <PageWave origin={aboutMarkRef} />
      <PublicHeader />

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

      <FeaturedSchools schools={schools.slice(0, 3)} />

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
        <Link to="/contact" className="public-button public-button-primary public-courses-cta">
          Ask about a course <ArrowRight size={17} aria-hidden />
        </Link>
      </section>

      <section id="achievements" className="public-achievements">
        <div className="public-achievement-intro">
          <p className="public-eyebrow">A career in service</p>
          <h2>Experience that helps<br /><span>learners move forward.</span></h2>
          <p>
            Arun Sir’s work brings public-service experience into accessible exam guidance,
            community teaching and digital learning resources.
          </p>
          <Link to="/courses" className="public-button public-button-light">
            Explore learning resources <ArrowRight size={17} aria-hidden />
          </Link>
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

      <PublicFooter />
    </main>
  )
}
