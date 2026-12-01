/**
 * DEVELOPMENT FIXTURES ONLY. Generated deterministically so the UI can be built
 * before the Spring Boot API exists. Never imported by production code paths.
 */
import { addDays, differenceInCalendarDays, formatISO, parseISO, subDays, subMinutes } from 'date-fns'
import type { Permission, Role } from '@/constants/roles'
import { PERMISSIONS } from '@/constants/roles'
import type { ActivityItem, TrendPoint } from '@/features/dashboard/types'
import type { School, SchoolStatus } from '@/features/schools/types'
import type { SchoolClass } from '@/features/classes/types'
import { getCourseById, getCourseLessons } from '@/features/courses/data/courseCatalog'
import type { StudentActivitySummary, StudentCourseProgress } from '@/features/courses/types'
import type { AuthUser } from '@/types/auth'

let seed = 42
const rand = () => {
  seed = (seed * 16807) % 2147483647
  return (seed - 1) / 2147483646
}
const between = (min: number, max: number) => Math.round(min + rand() * (max - min))

const PLACES = [
  ['Hajipur', 'Vaishali'], ['Patna City', 'Patna'], ['Danapur', 'Patna'], ['Sonpur', 'Saran'],
  ['Chapra', 'Saran'], ['Bhagalpur', 'Bhagalpur'], ['Munger', 'Munger'], ['Barh', 'Patna'],
  ['Buxar', 'Buxar'], ['Begusarai', 'Begusarai'], ['Mokama', 'Patna'], ['Gopalganj', 'Gopalganj'],
  ['Siwan', 'Siwan'], ['Ara', 'Bhojpur'], ['Samastipur', 'Samastipur'], ['Khagaria', 'Khagaria'],
] as const
const ADMINS = ['Ravi Kumar', 'Sunita Devi', 'Amit Sinha', 'Priya Kumari', 'Manoj Yadav', 'Neha Singh', 'Rakesh Jha', 'Anjali Mishra']

export const schools: School[] = Array.from({ length: 46 }, (_, i) => {
  const [city, district] = PLACES[i % PLACES.length]!
  const status: SchoolStatus = i % 11 === 4 ? 'SUSPENDED' : i % 9 === 7 ? 'PENDING' : 'ACTIVE'
  const admin = status === 'PENDING' ? null : ADMINS[i % ADMINS.length]!
  return {
    id: `sch_${(i + 1).toString().padStart(3, '0')}`,
    code: `GGH-${city.slice(0, 3).toUpperCase()}${Math.floor(i / PLACES.length) + 1}`,
    name: `Ganga Ghaat Mini School, ${city}${i >= PLACES.length ? ` ${Math.floor(i / PLACES.length) + 1}` : ''}`,
    city,
    district,
    state: 'Bihar',
    board: i % 3 === 0 ? 'BSEB' : 'CBSE',
    adminName: admin,
    adminEmail: admin ? `${admin.split(' ')[0]!.toLowerCase()}.${i + 1}@asgg.in` : null,
    phone: `9${between(100000000, 999999999)}`,
    studentCount: status === 'PENDING' ? 0 : between(120, 640),
    teacherCount: status === 'PENDING' ? 0 : between(6, 28),
    status,
    createdAt: formatISO(subDays(new Date(), 30 + i * 9)),
  }
})

export const schoolClasses: SchoolClass[] = schools.flatMap((school) =>
  ['Class 6', 'Class 7', 'Class 8'].map((name, index) => ({
    id: `${school.id}_class_${index + 1}`,
    schoolId: school.id,
    name,
    section: 'A',
    studentCount: 24 + index * 3,
    createdAt: formatISO(subDays(new Date(), 90 - index * 12)),
  })),
)

const ALL: Permission[] = [...PERMISSIONS]
const users: Record<string, AuthUser> = {
  'superadmin@asgg.in': { id: 'u_1', fullName: 'Arun Kumar', email: 'superadmin@asgg.in', role: 'SUPER_ADMIN', schoolId: null, schoolName: null, avatarUrl: null, permissions: ALL },
  'schooladmin@asgg.in': { id: 'u_2', fullName: 'Ravi Kumar', email: 'schooladmin@asgg.in', role: 'SCHOOL_ADMIN', schoolId: 'sch_001', schoolName: 'GGMS Hajipur', avatarUrl: null, permissions: ['class:read', 'class:write', 'student:read', 'student:write', 'teacher:read', 'teacher:write', 'attendance:read', 'course:read', 'assignment:read', 'exam:read', 'report:read'] },
  'teacher@asgg.in': { id: 'u_3', fullName: 'Pooja Sharma', email: 'teacher@asgg.in', role: 'TEACHER', schoolId: 'sch_001', schoolName: 'GGMS Hajipur', avatarUrl: null, permissions: ['student:read', 'attendance:read', 'attendance:write', 'assignment:write', 'exam:write'] },
  'student@asgg.in': { id: 'u_4', fullName: 'Aditya Raj', email: 'student@asgg.in', role: 'STUDENT', schoolId: 'sch_001', schoolName: 'GGMS Hajipur', avatarUrl: null, permissions: [] },
  'parent@asgg.in': { id: 'u_5', fullName: 'Suresh Prasad', email: 'parent@asgg.in', role: 'PARENT', schoolId: 'sch_001', schoolName: 'GGMS Hajipur', avatarUrl: null, permissions: [] },
}
export const MOCK_PASSWORD = 'Password@123'
export const findUser = (email: string) => users[email.toLowerCase()]

export function trendPoints(from: string, to: string, scale: number): TrendPoint[] {
  const start = parseISO(from)
  const days = Math.min(differenceInCalendarDays(parseISO(to), start), 365)
  return Array.from({ length: days + 1 }, (_, i) => {
    const d = addDays(start, i)
    const weekend = d.getDay() === 0
    const wave = Math.sin(i / 3) * 0.08
    return {
      date: formatISO(d, { representation: 'date' }),
      activeUsers: Math.round(scale * (weekend ? 0.35 : 0.78 + wave + rand() * 0.06)),
      attendanceRate: weekend ? 0 : 84 + wave * 40 + rand() * 6,
      videoWatchHours: scale * (weekend ? 0.12 : 0.22 + rand() * 0.06),
      assignmentsSubmitted: Math.round(scale * (weekend ? 0.05 : 0.18 + rand() * 0.05)),
    }
  })
}

const ACTIONS: [Role, string, string][] = [
  ['TEACHER', 'marked attendance for', 'Class 6 – A'],
  ['STUDENT', 'completed lesson', 'Fractions – Part 2'],
  ['SCHOOL_ADMIN', 'enrolled', '14 new students'],
  ['TEACHER', 'published assignment', 'Science Worksheet 4'],
  ['STUDENT', 'submitted exam', 'Unit Test – Hindi'],
  ['SUPER_ADMIN', 'assigned course', 'Spoken English Basics'],
  ['TEACHER', 'uploaded notes', 'Chapter 3 – Plant Tissues (PDF)'],
  ['STUDENT', 'watched', 'Bihar Geography – Rivers'],
]
const NAMES = ['Pooja Sharma', 'Aditya Raj', 'Ravi Kumar', 'Kavya Kumari', 'Rohit Paswan', 'Arun Kumar', 'Shalini Verma', 'Ankit Mehta']

export function activity(schoolId: string | null): ActivityItem[] {
  const pool = schoolId ? schools.filter((s) => s.id === schoolId) : schools.filter((s) => s.status === 'ACTIVE')
  return Array.from({ length: 12 }, (_, i) => {
    const [role, action, target] = ACTIONS[i % ACTIONS.length]!
    return {
      id: `act_${i}`,
      actorName: NAMES[(i * 3) % NAMES.length]!,
      actorRole: role,
      action,
      target,
      schoolName: role === 'SUPER_ADMIN' ? null : (pool[i % pool.length]?.name ?? null),
      occurredAt: formatISO(subMinutes(new Date(), i * 17 + 3)),
    }
  })
}

function createCourseProgress(
  courseId: string,
  completedLessonIndexes: number[],
  watchTimeSeconds: number,
): StudentCourseProgress {
  const course = getCourseById(courseId)
  if (!course) throw new Error(`Unknown demo course: ${courseId}`)
  const lessons = getCourseLessons(course)

  return {
    courseId,
    courseTitle: course.title,
    completedLessonIds: completedLessonIndexes.flatMap((index) => {
      const lesson = lessons[index]
      return lesson ? [lesson.id] : []
    }),
    lessonWatchSeconds: Object.fromEntries(
      lessons.map((lesson) => [lesson.id, Math.floor(watchTimeSeconds / lessons.length)]),
    ),
    totalLessons: lessons.length,
    watchTimeSeconds,
    lastActivityAt: formatISO(subMinutes(new Date(), 27)),
  }
}

function copyStudentActivity(summary: StudentActivitySummary): StudentActivitySummary {
  return {
    ...summary,
    courses: summary.courses.map((course) => ({
      ...course,
      completedLessonIds: [...course.completedLessonIds],
      lessonWatchSeconds: { ...course.lessonWatchSeconds },
    })),
    weeklyActivity: summary.weeklyActivity.map((day) => ({ ...day })),
    recentActivity: summary.recentActivity.map((event) => ({ ...event })),
  }
}

function createStudentActivity(studentName: string): StudentActivitySummary {
  const courses = [
    createCourseProgress('upsc', [1, 2, 3], 3_600),
    createCourseProgress('bpsc', [0, 1], 2_400),
    createCourseProgress('ssc', [], 1_980),
  ]
  const weeklyActivity = [12, 0, 28, 16, 34, 22, 18].map((minutesStudied, index) => ({
    date: formatISO(subDays(new Date(), 6 - index), { representation: 'date' }),
    minutesStudied,
    watchTimeSeconds: minutesStudied * 60,
    lessonsCompleted: index % 3 === 0 ? 1 : 0,
  }))
  const upsc = getCourseById('upsc')
  if (!upsc) throw new Error('The UPSC demo course is missing from the catalog')
  const upscLessons = getCourseLessons(upsc)
  const bpsc = getCourseById('bpsc')
  if (!bpsc) throw new Error('The BPSC demo course is missing from the catalog')
  const bpscLessons = getCourseLessons(bpsc)
  const recentUpscLesson = upscLessons[3]
  const recentBpscLesson = bpscLessons[1]
  if (!recentUpscLesson || !recentBpscLesson) throw new Error('Demo course lessons are missing')

  return {
    studentName,
    courses,
    totalLessonsCompleted: courses.reduce((total, course) => total + course.completedLessonIds.length, 0),
    totalWatchTimeSeconds: courses.reduce((total, course) => total + course.watchTimeSeconds, 0),
    currentStreakDays: 4,
    weeklyActivity,
    recentActivity: [
      { id: 'student-act-1', action: `Completed ${recentUpscLesson.title}`, courseTitle: upsc.title, occurredAt: formatISO(subMinutes(new Date(), 27)) },
      { id: 'student-act-2', action: `Completed ${recentBpscLesson.title}`, courseTitle: bpsc.title, occurredAt: formatISO(subDays(new Date(), 1)) },
      { id: 'student-act-3', action: 'Watched a lesson', courseTitle: upsc.title, occurredAt: formatISO(subDays(new Date(), 2)) },
    ],
    isDemoData: true,
  }
}

const studentActivityRecords = new Map<string, StudentActivitySummary>([
  ['u_4', createStudentActivity('Aditya Raj')],
])

function ensureStudentActivity(studentId: string, studentName: string) {
  let summary = studentActivityRecords.get(studentId)
  if (!summary) {
    summary = {
      studentName,
      courses: [],
      totalLessonsCompleted: 0,
      totalWatchTimeSeconds: 0,
      currentStreakDays: 0,
      weeklyActivity: Array.from({ length: 7 }, (_, index) => ({
        date: formatISO(subDays(new Date(), 6 - index), { representation: 'date' }),
        minutesStudied: 0,
        watchTimeSeconds: 0,
        lessonsCompleted: 0,
      })),
      recentActivity: [],
      isDemoData: true,
    }
    studentActivityRecords.set(studentId, summary)
  }
  return summary
}

export function getStudentActivity(studentId: string, studentName: string) {
  const summary = ensureStudentActivity(studentId, studentName)
  return copyStudentActivity(summary)
}

export function updateStudentLessonProgress(
  studentId: string,
  studentName: string,
  courseId: string,
  lessonId: string,
  progress: { completed?: boolean; watchedSeconds?: number },
) {
  const current = ensureStudentActivity(studentId, studentName)
  const courseProgress = current.courses.find((course) => course.courseId === courseId)
  const course = getCourseById(courseId)
  const lesson = course ? getCourseLessons(course).find((item) => item.id === lessonId) : undefined
  if (!courseProgress || !lesson) return null

  const previousWatchTime = courseProgress.lessonWatchSeconds[lessonId] ?? 0
  const watchTimeDelta = progress.watchedSeconds === undefined
    ? 0
    : Math.max(0, Math.floor(progress.watchedSeconds) - previousWatchTime)
  const isNewCompletion = progress.completed === true && !courseProgress.completedLessonIds.includes(lessonId)

  if (watchTimeDelta > 0) {
    courseProgress.lessonWatchSeconds[lessonId] = previousWatchTime + watchTimeDelta
    courseProgress.watchTimeSeconds += watchTimeDelta
    current.totalWatchTimeSeconds += watchTimeDelta
  }
  if (isNewCompletion) {
    courseProgress.completedLessonIds.push(lessonId)
    current.totalLessonsCompleted += 1
  }

  if (watchTimeDelta > 0 || isNewCompletion) {
    const now = new Date()
    const occurredAt = formatISO(now)
    courseProgress.lastActivityAt = occurredAt
    current.currentStreakDays = Math.max(1, current.currentStreakDays)
    const today = formatISO(now, { representation: 'date' })
    const todayActivity = current.weeklyActivity.find((day) => day.date === today)
    if (todayActivity) {
      todayActivity.watchTimeSeconds += watchTimeDelta
      todayActivity.minutesStudied = Math.floor(todayActivity.watchTimeSeconds / 60)
      if (isNewCompletion) todayActivity.lessonsCompleted += 1
    }
    current.recentActivity.unshift({
      id: `student-act-${Date.now()}`,
      action: isNewCompletion ? `Completed ${lesson.title}` : `Watched ${lesson.title}`,
      courseTitle: courseProgress.courseTitle,
      occurredAt,
    })
    current.recentActivity = current.recentActivity.slice(0, 8)
  }

  return copyStudentActivity(current)
}
