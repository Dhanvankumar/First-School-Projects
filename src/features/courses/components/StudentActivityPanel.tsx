import { format, formatDistanceToNow, parseISO } from 'date-fns'
import {
  ArrowRight,
  Award,
  BookOpenCheck,
  CheckCircle2,
  Clock3,
  Flame,
  LockKeyhole,
} from 'lucide-react'
import { Link } from 'react-router'
import { useAuthStore } from '@/store/authStore'
import { useStudentActivity, useUpdateStudentLessonProgress } from '../hooks/useStudentActivity'

function formatWatchTime(seconds: number) {
  const totalMinutes = Math.floor(Math.max(0, seconds) / 60)
  const hours = Math.floor(totalMinutes / 60)
  const minutes = totalMinutes % 60
  return hours > 0 ? `${hours}h ${minutes}m` : `${minutes}m`
}

function formatRelativeDate(value: string) {
  const date = parseISO(value)
  return Number.isNaN(date.getTime()) ? 'Recently' : formatDistanceToNow(date, { addSuffix: true })
}

function formatDay(value: string) {
  const date = parseISO(value)
  return Number.isNaN(date.getTime()) ? '' : format(date, 'EEEEE')
}

export function StudentActivityPanel({ courseId, lessonId }: { courseId: string; lessonId: string }) {
  const user = useAuthStore((state) => state.user)
  const isStudent = user?.role === 'STUDENT'
  const activityQuery = useStudentActivity(user?.id, isStudent)
  const updateProgress = useUpdateStudentLessonProgress(user?.id ?? '')
  const activity = activityQuery.data
  const currentCourse = activity?.courses.find((course) => course.courseId === courseId)
  const lessonCompleted = currentCourse?.completedLessonIds.includes(lessonId) ?? false
  const peakMinutes = Math.max(1, ...(activity?.weeklyActivity.map((day) => day.minutesStudied) ?? []))

  if (!isStudent) {
    return (
      <section className="student-activity-signin">
        <div className="student-activity-signin-icon"><LockKeyhole size={21} aria-hidden /></div>
        <div>
          <p className="course-eyebrow">Student activity</p>
          <h2>Your learning progress, all in one place.</h2>
          <p>Sign in with a student account to track completed lessons, course progress and learning streaks.</p>
        </div>
        <Link className="course-primary-link" to="/login">Student sign in <ArrowRight size={16} aria-hidden /></Link>
      </section>
    )
  }

  if (activityQuery.isPending) {
    return (
      <section className="student-activity-panel" aria-live="polite">
        <p className="course-eyebrow">Student activity</p>
        <h2>Loading your learning record…</h2>
      </section>
    )
  }

  if (activityQuery.error || !activity) {
    return (
      <section className="student-activity-panel">
        <p className="course-eyebrow">Student activity</p>
        <h2>We couldn’t load your learning record.</h2>
        <p className="student-activity-error" role="alert">
          {activityQuery.error instanceof Error ? activityQuery.error.message : 'The activity service returned no data.'}
        </p>
        <button type="button" className="student-activity-retry" onClick={() => void activityQuery.refetch()}>
          Try again
        </button>
      </section>
    )
  }

  const statCards = [
    { label: 'Courses watched', value: String(activity.courses.filter((course) => course.watchTimeSeconds > 0).length), icon: BookOpenCheck },
    { label: 'Lessons completed', value: String(activity.totalLessonsCompleted), icon: CheckCircle2 },
    { label: 'Learning time', value: formatWatchTime(activity.totalWatchTimeSeconds), icon: Clock3 },
    { label: 'Day streak', value: `${activity.currentStreakDays} days`, icon: Flame },
  ]

  return (
    <section className="student-activity-panel">
      <div className="student-activity-heading">
        <div>
          <p className="course-eyebrow"><Award size={15} aria-hidden />Your learning record</p>
          <h2>Look how far you’ve come, {activity.studentName.split(' ')[0]}.</h2>
          <p>Every focused lesson is progress worth celebrating.</p>
        </div>
        {activity.isDemoData && <span className="student-activity-demo-badge">Sample data</span>}
      </div>

      <div className="student-activity-stats">
        {statCards.map(({ label, value, icon: Icon }) => (
          <article className="student-activity-stat" key={label}>
            <span className="student-activity-stat-icon"><Icon size={18} aria-hidden /></span>
            <span className="student-activity-stat-label">{label}</span>
            <strong>{value}</strong>
          </article>
        ))}
      </div>

      <div className="student-activity-grid">
        <section className="student-activity-card student-course-progress">
          <div className="student-activity-card-heading">
            <div><p className="course-eyebrow">Keep your momentum</p><h3>Course progress</h3></div>
            <BookOpenCheck size={18} aria-hidden />
          </div>
          {activity.courses.length === 0 ? (
            <p className="student-activity-empty">Your course progress will appear here after you enroll.</p>
          ) : (
            <div className="student-progress-list">
              {activity.courses.map((course) => {
                const percent = course.totalLessons > 0
                  ? Math.min(100, Math.round((course.completedLessonIds.length / course.totalLessons) * 100))
                  : 0
                return (
                  <article className="student-progress-item" key={course.courseId}>
                    <div className="student-progress-title"><strong>{course.courseTitle}</strong><span>{percent}%</span></div>
                    <div className="student-progress-track" role="progressbar" aria-label={`${course.courseTitle} progress`} aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100}>
                      <span style={{ width: `${percent}%` }} />
                    </div>
                    <p>{course.completedLessonIds.length} of {course.totalLessons} lessons complete · {formatWatchTime(course.watchTimeSeconds)} watched</p>
                  </article>
                )
              })}
            </div>
          )}
          {!currentCourse && (
            <div className="student-activity-enroll-note">
              <LockKeyhole size={15} aria-hidden />
              <span>Enroll in this course to add it to your student record.</span>
            </div>
          )}
          <button
            type="button"
            className={`student-complete-lesson${lessonCompleted ? ' is-complete' : ''}`}
            disabled={!currentCourse || lessonCompleted || updateProgress.isPending}
            onClick={() => updateProgress.mutate({ courseId, lessonId, input: { completed: true } })}
          >
            <CheckCircle2 size={16} aria-hidden />
            {lessonCompleted ? 'Lesson completed' : updateProgress.isPending ? 'Saving progress…' : 'Mark current lesson complete'}
          </button>
        </section>

        <section className="student-activity-card student-weekly-activity">
          <div className="student-activity-card-heading">
            <div><p className="course-eyebrow">One day at a time</p><h3>Your last 7 days</h3></div>
            <Flame size={18} aria-hidden />
          </div>
          <div className="student-weekly-bars" role="img" aria-label="Daily learning minutes for the last seven days">
            {activity.weeklyActivity.map((day) => (
              <div className="student-weekly-day" key={day.date}>
                <span className="student-weekly-value">{day.minutesStudied > 0 ? `${day.minutesStudied}m` : ''}</span>
                <span className="student-weekly-bar-track">
                  <span style={{ height: `${Math.max(4, (day.minutesStudied / peakMinutes) * 100)}%` }} />
                </span>
                <span className="student-weekly-label">{formatDay(day.date)}</span>
              </div>
            ))}
          </div>
          <p className="student-activity-motivation">
            {activity.currentStreakDays > 0
              ? `You’re on a ${activity.currentStreakDays}-day streak. Keep showing up for your goals.`
              : 'Your next learning streak starts with one focused lesson.'}
          </p>
          <p className="student-activity-footnote">Watch time is counted by the course service when lesson playback is connected.</p>
        </section>
      </div>

      <section className="student-activity-recent">
        <div className="student-activity-card-heading">
          <div><p className="course-eyebrow">Small wins add up</p><h3>Recent activity</h3></div>
          <ArrowRight size={18} aria-hidden />
        </div>
        {activity.recentActivity.length === 0 ? (
          <p className="student-activity-empty">Complete your first lesson and it will appear here.</p>
        ) : (
          <ul>
            {activity.recentActivity.map((event) => (
              <li key={event.id}>
                <span className="student-activity-event-icon"><CheckCircle2 size={15} aria-hidden /></span>
                <span><strong>{event.action}</strong><small>{event.courseTitle}</small></span>
                <time dateTime={event.occurredAt}>{formatRelativeDate(event.occurredAt)}</time>
              </li>
            ))}
          </ul>
        )}
      </section>
    </section>
  )
}
