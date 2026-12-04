import { useEffect, useState } from 'react'
import {
  ArrowRight,
  ArrowUpRight,
  BookOpenCheck,
  Check,
  Clock3,
  GraduationCap,
  LockKeyhole,
  Play,
  Sparkles,
} from 'lucide-react'
import { toast } from 'sonner'
import { Link, useNavigate, useParams } from 'react-router'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { CourseHeader } from '../components/CourseHeader'
import { getCourseById, getCourseLessons } from '../data/courseCatalog'
import { enrollInDemoCourse, isDemoEnrolled } from '../data/demoEnrollment'

type AccessState = 'checking' | 'enrolled' | 'not-enrolled' | 'error'

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : 'Could not save your demo enrollment. Please try again.'
}

export function CourseDetailPage() {
  const { courseId } = useParams()
  const course = getCourseById(courseId)
  const navigate = useNavigate()
  const [access, setAccess] = useState<AccessState>('checking')
  const [accessError, setAccessError] = useState('')
  const [checkoutOpen, setCheckoutOpen] = useState(false)

  useEffect(() => {
    if (!course) return
    try {
      setAccess(isDemoEnrolled(course.id) ? 'enrolled' : 'not-enrolled')
      setAccessError('')
    } catch (error) {
      setAccess('error')
      setAccessError(getErrorMessage(error))
    }
  }, [course?.id])

  if (!course) {
    return (
      <main className="course-page">
        <CourseHeader backTo="/" backLabel="Home" />
        <section className="course-not-found">
          <p className="course-eyebrow">Course not found</p>
          <h1>Let’s find a learning path for you.</h1>
          <Link className="course-primary-link" to="/#courses">Browse all courses <ArrowRight size={17} aria-hidden /></Link>
        </section>
      </main>
    )
  }

  const selectedCourse = course
  const lessons = getCourseLessons(course)

  function confirmDemoEnrollment() {
    try {
      enrollInDemoCourse(selectedCourse.id)
      setAccess('enrolled')
      setAccessError('')
      setCheckoutOpen(false)
      toast.success(`${selectedCourse.title} demo course unlocked`)
      navigate(`/courses/${selectedCourse.id}/learn`)
    } catch (error) {
      const message = getErrorMessage(error)
      setAccessError(message)
      toast.error(message)
    }
  }

  return (
    <main className="course-page">
      <CourseHeader backTo="/" backLabel="Home" />
      <div className="course-page-content">
        <nav className="course-breadcrumbs" aria-label="Breadcrumb">
          <Link to="/">Home</Link><span>/</span><Link to="/#courses">Courses</Link><span>/</span><span>{course.title}</span>
        </nav>

        <section className="course-detail-hero">
          <div className="course-detail-copy">
            <p className="course-eyebrow"><Sparkles size={15} aria-hidden />{course.category} <span>·</span> Demo course</p>
            <h1>{course.title}<br /><span>prepare with purpose.</span></h1>
            <p className="course-detail-description">{course.description}</p>
            <div className="course-detail-tags">
              <span><GraduationCap size={16} aria-hidden />{course.level}</span>
              <span><Clock3 size={15} aria-hidden />Self-paced</span>
              <span><BookOpenCheck size={15} aria-hidden />{lessons.length} sample lessons</span>
            </div>
            <div className="course-detail-actions">
              {access === 'enrolled' ? (
                <Button className="course-primary-button" onClick={() => navigate(`/courses/${course.id}/learn`)}>
                  Continue learning <ArrowRight size={17} aria-hidden />
                </Button>
              ) : (
                <Button className="course-primary-button" disabled={access !== 'not-enrolled'} onClick={() => setCheckoutOpen(true)}>
                  Enroll in demo · ₹0 <ArrowRight size={17} aria-hidden />
                </Button>
              )}
              <Link className="course-secondary-link" to={`/courses/${course.id}/learn`}>
                <Play size={16} aria-hidden /> Preview sample lesson
              </Link>
            </div>
            {accessError && <p className="course-inline-error" role="alert">{accessError}</p>}
            <p className="course-demo-caption">Demo checkout only — no payment is collected and no real course access is sold.</p>
          </div>

          <aside className="course-enroll-card">
            <div className="course-enroll-art"><BookOpenCheck size={32} aria-hidden /><span>GG</span></div>
            <p className="course-enroll-kicker">Your learning path</p>
            <h2>{course.title} foundations</h2>
            <p>Explore the sample curriculum and try the first lesson at your own pace.</p>
            <div className="course-enroll-price"><strong>₹0</strong><span>demo enrollment</span></div>
            <div className="course-enroll-includes">
              <span><Check size={15} aria-hidden />Sample curriculum</span>
              <span><Check size={15} aria-hidden />One preview lesson</span>
              <span><Check size={15} aria-hidden />Demo access saved in this browser</span>
            </div>
            {access === 'enrolled' ? (
              <Button className="course-primary-button course-enroll-button" onClick={() => navigate(`/courses/${course.id}/learn`)}>
                Open course <ArrowRight size={16} aria-hidden />
              </Button>
            ) : (
              <Button className="course-primary-button course-enroll-button" disabled={access !== 'not-enrolled'} onClick={() => setCheckoutOpen(true)}>
                Get demo access <ArrowRight size={16} aria-hidden />
              </Button>
            )}
          </aside>
        </section>

        <section className="course-detail-section">
          <div className="course-section-heading">
            <p className="course-eyebrow">What you’ll work on</p>
            <h2>A thoughtful path, one step at a time.</h2>
          </div>
          <div className="course-outcome-grid">
            {course.outcomes.map((outcome, index) => (
              <article className="course-outcome-card" key={outcome}>
                <span>0{index + 1}</span><Check size={18} aria-hidden /><p>{outcome}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="course-detail-section course-curriculum-section">
          <div className="course-section-heading">
            <div><p className="course-eyebrow">Sample curriculum</p><h2>See what’s inside.</h2></div>
            <p>{course.modules.length} modules <span>·</span> {lessons.length} lessons <span>·</span> First lesson available as a preview</p>
          </div>
          <div className="course-curriculum-list">
            {course.modules.map((module, moduleIndex) => (
              <article className="course-module" key={module.title}>
                <div className="course-module-heading">
                  <span className="course-module-number">MODULE 0{moduleIndex + 1}</span>
                  <h3>{module.title}</h3>
                  <span className="course-module-count">{module.lessons.length} lessons</span>
                </div>
                <ul>
                  {module.lessons.map((lesson, lessonIndex) => {
                    const isPreview = moduleIndex === 0 && lessonIndex === 0
                    return (
                      <li key={lesson}>
                        {isPreview ? <Play size={15} aria-hidden /> : <LockKeyhole size={15} aria-hidden />}
                        <span>{lesson}</span>
                        <small>{isPreview ? 'Preview' : 'Demo lesson'}</small>
                      </li>
                    )
                  })}
                </ul>
              </article>
            ))}
          </div>
        </section>

        <section className="course-next-step">
          <div><p className="course-eyebrow">Ready when you are</p><h2>Start with the first lesson.</h2><p>Try the sample lesson before deciding whether this learning path is right for you.</p></div>
          <Link className="course-secondary-link" to={`/courses/${course.id}/learn`}>Open lesson preview <ArrowUpRight size={16} aria-hidden /></Link>
        </section>
        <footer className="course-footer"><Link to="/">Arun Sir Ganga Ghaat</Link><span>Learning with purpose, inspired by the Ganga.</span><Link to="/#courses">Browse courses</Link></footer>
      </div>

      <Dialog open={checkoutOpen} onOpenChange={setCheckoutOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Demo enrollment</DialogTitle>
            <DialogDescription>Review this free prototype enrollment before unlocking the sample course.</DialogDescription>
          </DialogHeader>
          <div className="course-checkout-summary">
            <div><span>{course.title} foundations</span><strong>₹0</strong></div>
            <p>This is a demo only. It will not charge you, collect payment details, or create a real student account.</p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCheckoutOpen(false)}>Not now</Button>
            <Button onClick={confirmDemoEnrollment}>Confirm demo enrollment</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </main>
  )
}
