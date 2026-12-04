const STORAGE_KEY = 'asgg-demo-course-enrollments'

function readEnrollments() {
  const raw = window.localStorage.getItem(STORAGE_KEY)
  if (!raw) return []

  const value: unknown = JSON.parse(raw)
  if (!Array.isArray(value) || !value.every((courseId): courseId is string => typeof courseId === 'string')) {
    throw new Error('Saved demo enrollments are invalid. Clear this site’s local storage and try again.')
  }

  return value
}

export function isDemoEnrolled(courseId: string) {
  return readEnrollments().includes(courseId)
}

export function enrollInDemoCourse(courseId: string) {
  const enrollments = readEnrollments()
  if (!enrollments.includes(courseId)) {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify([...enrollments, courseId]))
  }
}
