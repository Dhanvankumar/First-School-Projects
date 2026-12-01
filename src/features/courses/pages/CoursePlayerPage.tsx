import { useEffect, useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  CirclePlay,
  Clock3,
  LockKeyhole,
  Play,
} from 'lucide-react'
import { Link, useParams } from 'react-router'
import { StudentActivityPanel } from '../components/StudentActivityPanel'
import { CourseHeader } from '../components/CourseHeader'
import { getCourseById, getCourseLessons } from '../data/courseCatalog'
import { isDemoEnrolled } from '../data/demoEnrollment'

type AccessState = 'checking' | 'enrolled' | 'not-enrolled' | 'error'

export function CoursePlayerPage() {
  const { courseId } = useParams()
  const course = getCourseById(courseId)
  const [access, setAccess] = useState<AccessState>('checking')
  const [accessError, setAccessError] = useState('')
  const [activeLessonIndex, setActiveLessonIndex] = useState(0)

  useEffect(() => {
    if (!course) return
    try {
      setAccess(isDemoEnrolled(course.id) ? 'enrolled' : 'not-enrolled')
      setAccessError('')
    } catch (error) {
      setAccess('error')
      setAccessError(error instanceof Error ? error.message : 'Could not read demo course access.')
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

  const lessons = getCourseLessons(course)
  const activeLesson = lessons[activeLessonIndex]
  if (!activeLesson) {
    return (
      <main className="course-page">
        <CourseHeader backTo={`/courses/${course.id}`} backLabel="Course overview" />
        <section className="course-not-found">
          <p className="course-eyebrow">Lesson unavailable</p>
          <h1>This sample lesson could not be opened.</h1>
          <Link className="course-primary-link" to={`/courses/${course.id}`}>Return to course <ArrowRight size={17} aria-hidden /></Link>
        </section>
      </main>
    )
  }

  return (
    <main className="course-page course-learning-page">
      <CourseHeader backTo={`/courses/${course.id}`} backLabel="Course overview" />
      <div className="course-learning-content">
        <div className="course-learning-heading">
          <div><p className="course-eyebrow">{course.category} <span>·</span> Learning room</p><h1>{course.title}<span> / Sample course</span></h1></div>
          <Link className="course-secondary-link" to={`/courses/${course.id}`}><ArrowLeft size={15} aria-hidden /> Course overview</Link>
        </div>

        {access === 'error' && <p className="course-inline-error" role="alert">{accessError}</p>}
        {access === 'not-enrolled' && (
          <div className="course-preview-notice">
            <CirclePlay size={19} aria-hidden />
            <p><strong>You’re viewing the free preview.</strong> Enroll in the demo course to unlock the sample curriculum on this browser.</p>
            <Link to={`/courses/${course.id}`}><span>Demo enrollment · ₹0</span><ArrowRight size={15} aria-hidden /></Link>
          </div>
        )}
        {access === 'enrolled' && (
          <div className="course-preview-notice course-unlocked-notice">
            <CheckCircle2 size={19} aria-hidden />
            <p><strong>Demo course unlocked.</strong> This sample curriculum is saved in this browser; no payment was taken.</p>
          </div>
        )}

        <div className="course-learning-layout">
          <section className="course-lesson-view">
            <div className="course-video-placeholder">
              <div className="course-video-screen">
                <span className="course-video-badge"><Play size={13} fill="currentColor" aria-hidden /> SAMPLE LESSON</span>
                <div className="course-video-play"><Play size={27} fill="currentColor" aria-hidden /></div>
                <p>{activeLesson.title}</p>
                <small>Demo player · lesson video not connected yet</small>
              </div>
            </div>
            <div className="course-lesson-meta"><span><BookOpen size={15} aria-hidden />{activeLesson.moduleTitle}</span><span><Clock3 size={15} aria-hidden />{activeLesson.duration}</span></div>
            <h2>{activeLesson.title}</h2>
            <p className="course-lesson-description">
              This sample lesson is part of the {course.title} demo curriculum. A full lesson video and its learning materials can be connected when course content is available.
            </p>
            <div className="course-lesson-takeaways">
              <h3>In this lesson</h3>
              <ul>
                <li><CheckCircle2 size={16} aria-hidden />Explore the key ideas in {activeLesson.moduleTitle.toLowerCase()}.</li>
                <li><CheckCircle2 size={16} aria-hidden />Use a clear example to connect the topic with your preparation.</li>
                <li><CheckCircle2 size={16} aria-hidden />Review the concept and plan one question to practise next.</li>
              </ul>
            </div>
            <div className="course-player-pagination">
              <button type="button" disabled={activeLessonIndex === 0} onClick={() => setActiveLessonIndex((index) => index - 1)}>
                <ArrowLeft size={16} aria-hidden /> Previous lesson
              </button>
              <button
                type="button"
                disabled={activeLessonIndex === lessons.length - 1 || (access !== 'enrolled' && lessons[activeLessonIndex + 1]?.isPreview !== true)}
                onClick={() => setActiveLessonIndex((index) => index + 1)}
              >
                Next lesson <ArrowRight size={16} aria-hidden />
              </button>
            </div>
          </section>

          <aside className="course-player-sidebar">
            <div className="course-player-sidebar-heading"><div><p className="course-eyebrow">Course content</p><h2>{course.title}</h2></div><span>{lessons.length} lessons</span></div>
            <div className="course-player-lesson-list">
              {course.modules.map((module, moduleIndex) => (
                <section key={module.title} className="course-player-module">
                  <h3><span>0{moduleIndex + 1}</span>{module.title}</h3>
                  {module.lessons.map((lessonTitle, lessonIndex) => {
                    const flatIndex = course.modules
                      .slice(0, moduleIndex)
                      .reduce((count, item) => count + item.lessons.length, 0) + lessonIndex
                    const lesson = lessons[flatIndex]
                    if (!lesson) return null
                    const locked = access !== 'enrolled' && !lesson.isPreview
                    return (
                      <button
                        key={lessonTitle}
                        type="button"
                        className={`course-player-lesson${flatIndex === activeLessonIndex ? ' is-active' : ''}`}
                        disabled={locked}
                        aria-current={flatIndex === activeLessonIndex ? 'true' : undefined}
                        onClick={() => setActiveLessonIndex(flatIndex)}
                      >
                        {locked ? <LockKeyhole size={15} aria-hidden /> : <Play size={15} aria-hidden />}
                        <span>{lessonTitle}<small>{locked ? 'Enroll to unlock' : lesson.duration}</small></span>
                      </button>
                    )
                  })}
                </section>
              ))}
            </div>
            {access !== 'enrolled' && (
              <Link className="course-primary-link course-sidebar-cta" to={`/courses/${course.id}`}>
                Explore demo enrollment <ArrowRight size={15} aria-hidden />
              </Link>
            )}
          </aside>
        </div>
        <StudentActivityPanel courseId={course.id} lessonId={activeLesson.id} />
        <footer className="course-footer"><Link to="/">Arun Sir Ganga Ghaat</Link><span>Sample learning experience — lesson videos are not connected.</span><Link to="/#courses">Browse courses</Link></footer>
      </div>
    </main>
  )
}
