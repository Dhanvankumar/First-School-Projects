/** DEVELOPMENT ONLY — mirrors the Spring Boot contract in docs/ARCHITECTURE.md §10. */
import { formatISO } from 'date-fns'
import { delay, http, HttpResponse } from 'msw'
import type { DashboardSummary, PlatformOverview } from '@/features/dashboard/types'
import type { CreateSchoolClassInput, SchoolClass } from '@/features/classes/types'
import type { UpdateLessonProgressInput } from '@/features/courses/types'
import type { School, SchoolStatus } from '@/features/schools/types'
import type { AuthSession, AuthUser } from '@/types/auth'
import {
  activity,
  findUser,
  getStudentActivity,
  MOCK_PASSWORD,
  schoolClasses,
  schools,
  trendPoints,
  updateStudentLessonProgress,
} from './data'

const api = (path: string) => `*/api/v1${path}`

// Simulates the HttpOnly refresh cookie (MSW cannot set real HttpOnly cookies).
const SESSION_KEY = 'asgg-mock-session'
const sessionUser = (): AuthUser | undefined => {
  const email = sessionStorage.getItem(SESSION_KEY)
  return email ? findUser(email) : undefined
}

function fakeJwt(user: AuthUser) {
  const b64 = (o: object) => btoa(JSON.stringify(o)).replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_')
  const exp = Math.floor(Date.now() / 1000) + 15 * 60
  return `${b64({ alg: 'none' })}.${b64({ sub: user.id, role: user.role, exp })}.mock`
}

const session = (user: AuthUser): AuthSession => ({ accessToken: fakeJwt(user), expiresIn: 900, user })
const unauthorized = () => HttpResponse.json({ title: 'Unauthorized', status: 401 }, { status: 401 })
const forbidden = () => HttpResponse.json({ title: 'Forbidden', status: 403 }, { status: 403 })

const requireUser = (request: Request) =>
  request.headers.get('Authorization')?.startsWith('Bearer ') ? sessionUser() : undefined

const metric = (value: number, drift = 0.06) => ({ value, previous: Math.round(value * (1 - drift) * 10) / 10 })

export const handlers = [
  http.post(api('/auth/login'), async ({ request }) => {
    await delay(500)
    const body = (await request.json()) as { email: string; password: string }
    const user = findUser(body.email)
    if (!user || body.password !== MOCK_PASSWORD) {
      return HttpResponse.json({ title: 'Bad credentials', status: 401 }, { status: 401 })
    }
    sessionStorage.setItem(SESSION_KEY, user.email)
    return HttpResponse.json(session(user))
  }),

  http.post(api('/auth/refresh'), async () => {
    await delay(200)
    const user = sessionUser()
    return user ? HttpResponse.json(session(user)) : unauthorized()
  }),

  http.post(api('/auth/logout'), () => {
    sessionStorage.removeItem(SESSION_KEY)
    return new HttpResponse(null, { status: 204 })
  }),

  http.get(api('/auth/me'), ({ request }) => {
    const user = requireUser(request)
    return user ? HttpResponse.json(user) : unauthorized()
  }),

  http.get(api('/analytics/platform/overview'), async ({ request }) => {
    if (!requireUser(request)) return unauthorized()
    await delay(450)
    const url = new URL(request.url)
    const schoolId = url.searchParams.get('schoolId')
    const scope = schoolId ? schools.filter((s) => s.id === schoolId) : schools
    const students = scope.reduce((n, s) => n + s.studentCount, 0)
    const teachers = scope.reduce((n, s) => n + s.teacherCount, 0)
    const active = scope.filter((s) => s.status === 'ACTIVE').length
    const body: PlatformOverview = {
      totalSchools: { value: scope.length, previous: null },
      activeSchools: { value: active, previous: null },
      inactiveSchools: { value: scope.length - active, previous: null },
      totalStudents: metric(students, 0.04),
      totalTeachers: metric(teachers, 0.02),
      dailyActiveUsers: metric(Math.round(students * 0.71), 0.08),
      attendanceRate: metric(87.4, 0.015),
      courseCompletionRate: metric(62.8, 0.05),
      videoWatchHours: metric(Math.round(students * 6.3), 0.11),
      assignmentCompletionRate: metric(78.2, -0.02),
      avgExamScore: metric(71.6, 0.01),
      generatedAt: formatISO(new Date()),
    }
    return HttpResponse.json(body)
  }),

  http.get(api('/analytics/platform/trends'), async ({ request }) => {
    if (!requireUser(request)) return unauthorized()
    await delay(550)
    const url = new URL(request.url)
    const schoolId = url.searchParams.get('schoolId')
    const scope = schoolId ? schools.filter((s) => s.id === schoolId) : schools
    const scale = scope.reduce((n, s) => n + s.studentCount, 0)
    return HttpResponse.json({
      points: trendPoints(url.searchParams.get('from')!, url.searchParams.get('to')!, scale),
    })
  }),

  http.get(api('/analytics/platform/school-comparison'), async ({ request }) => {
    if (!requireUser(request)) return unauthorized()
    await delay(500)
    const rows = schools
      .filter((s) => s.status === 'ACTIVE')
      .map((s, i) => ({
        schoolId: s.id,
        schoolName: s.name.replace('Ganga Ghaat Mini School, ', 'GGMS '),
        students: s.studentCount,
        attendanceRate: 76 + ((i * 37) % 22) + 0.4,
        avgExamScore: 58 + ((i * 53) % 34) + 0.2,
        courseCompletionRate: 45 + ((i * 29) % 45) + 0.6,
      }))
      .sort((a, b) => b.attendanceRate - a.attendanceRate)
      .slice(0, 10)
    return HttpResponse.json({ schools: rows })
  }),

  http.get(api('/activity'), async ({ request }) => {
    if (!requireUser(request)) return unauthorized()
    await delay(350)
    return HttpResponse.json({ items: activity(new URL(request.url).searchParams.get('schoolId')) })
  }),

  http.get(api('/schools/options'), ({ request }) => {
    if (!requireUser(request)) return unauthorized()
    return HttpResponse.json(schools.map((s) => ({ id: s.id, name: s.name })))
  }),

  http.get(api('/schools'), async ({ request }) => {
    if (!requireUser(request)) return unauthorized()
    await delay(400)
    const url = new URL(request.url)
    const page = Number(url.searchParams.get('page') ?? 0)
    const size = Number(url.searchParams.get('size') ?? 20)
    const q = url.searchParams.get('q')?.toLowerCase()
    const status = url.searchParams.get('status') as SchoolStatus | null
    const [field, dir] = (url.searchParams.get('sort') ?? 'createdAt,desc').split(',') as [keyof School, string]

    let rows = schools.filter(
      (s) =>
        (!status || s.status === status) &&
        (!q || [s.name, s.code, s.city, s.district].some((v) => v.toLowerCase().includes(q))),
    )
    rows = [...rows].sort((a, b) => {
      const x = a[field] ?? ''
      const y = b[field] ?? ''
      const cmp = typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y))
      return dir === 'desc' ? -cmp : cmp
    })
    return HttpResponse.json({
      content: rows.slice(page * size, page * size + size),
      totalElements: rows.length,
      totalPages: Math.ceil(rows.length / size),
      number: page,
      size,
    })
  }),

  http.post(api('/schools'), async ({ request }) => {
    if (!requireUser(request)) return unauthorized()
    await delay(700)
    const body = (await request.json()) as Record<string, string>
    if (schools.some((s) => s.code === body.code)) {
      return HttpResponse.json(
        { title: 'Validation failed', status: 422, errors: { code: ['This school code is already in use'] } },
        { status: 422 },
      )
    }
    const school: School = {
      id: `sch_${Date.now()}`,
      code: body.code!,
      name: body.name!,
      city: body.city!,
      district: body.district!,
      state: body.state!,
      board: body.board!,
      adminName: body.adminName!,
      adminEmail: body.adminEmail!,
      phone: body.phone!,
      studentCount: 0,
      teacherCount: 0,
      status: 'PENDING',
      createdAt: formatISO(new Date()),
    }
    schools.unshift(school)
    return HttpResponse.json(school, { status: 201 })
  }),

  http.patch(api('/schools/status'), async ({ request }) => {
    if (!requireUser(request)) return unauthorized()
    await delay(500)
    const { ids, status } = (await request.json()) as { ids: string[]; status: SchoolStatus }
    schools.forEach((s) => {
      if (ids.includes(s.id)) s.status = status
    })
    return new HttpResponse(null, { status: 204 })
  }),

  http.get(api('/schools/:schoolId/classes'), async ({ request, params }) => {
    const user = requireUser(request)
    if (!user) return unauthorized()
    if (!user.permissions.includes('class:read')) return forbidden()
    const schoolId = String(params.schoolId)
    if (!schools.some((school) => school.id === schoolId)) {
      return HttpResponse.json({ title: 'School not found', status: 404 }, { status: 404 })
    }
    if (user.role === 'SCHOOL_ADMIN' && user.schoolId !== schoolId) return forbidden()
    await delay(350)
    return HttpResponse.json(schoolClasses.filter((schoolClass) => schoolClass.schoolId === schoolId))
  }),

  http.post(api('/schools/:schoolId/classes'), async ({ request, params }) => {
    const user = requireUser(request)
    if (!user) return unauthorized()
    if (!user.permissions.includes('class:write')) return forbidden()
    const schoolId = String(params.schoolId)
    if (!schools.some((school) => school.id === schoolId)) {
      return HttpResponse.json({ title: 'School not found', status: 404 }, { status: 404 })
    }
    if (user.role === 'SCHOOL_ADMIN' && user.schoolId !== schoolId) return forbidden()
    await delay(400)
    const body = (await request.json()) as CreateSchoolClassInput
    const duplicate = schoolClasses.some(
      (schoolClass) =>
        schoolClass.schoolId === schoolId &&
        schoolClass.name.toLowerCase() === body.name.trim().toLowerCase() &&
        schoolClass.section.toLowerCase() === body.section.trim().toLowerCase(),
    )
    if (duplicate) {
      return HttpResponse.json(
        {
          title: 'Validation failed',
          status: 422,
          errors: { name: ['This class and section already exist at this school'] },
        },
        { status: 422 },
      )
    }
    const schoolClass: SchoolClass = {
      id: `${schoolId}_class_${Date.now()}`,
      schoolId,
      name: body.name.trim(),
      section: body.section.trim().toUpperCase(),
      studentCount: 0,
      createdAt: formatISO(new Date()),
    }
    schoolClasses.push(schoolClass)
    return HttpResponse.json(schoolClass, { status: 201 })
  }),

  http.get(api('/students/me/activity'), async ({ request }) => {
    const user = requireUser(request)
    if (!user) return unauthorized()
    if (user.role !== 'STUDENT') return forbidden()
    await delay(350)
    return HttpResponse.json(getStudentActivity(user.id, user.fullName))
  }),

  http.put(api('/students/me/courses/:courseId/lessons/:lessonId/progress'), async ({ request, params }) => {
    const user = requireUser(request)
    if (!user) return unauthorized()
    if (user.role !== 'STUDENT') return forbidden()

    const payload: unknown = await request.json()
    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
      return HttpResponse.json({ title: 'Validation failed', status: 422 }, { status: 422 })
    }
    const body = payload as Record<string, unknown>
    const validCompletion = body.completed === undefined || typeof body.completed === 'boolean'
    const validWatchTime =
      body.watchedSeconds === undefined ||
      (typeof body.watchedSeconds === 'number' && Number.isFinite(body.watchedSeconds) && body.watchedSeconds >= 0)
    if (!validCompletion || !validWatchTime || (body.completed !== true && body.watchedSeconds === undefined)) {
      return HttpResponse.json({ title: 'Validation failed', status: 422 }, { status: 422 })
    }

    const progress: UpdateLessonProgressInput = {
      ...(typeof body.completed === 'boolean' ? { completed: body.completed } : {}),
      ...(typeof body.watchedSeconds === 'number' ? { watchedSeconds: body.watchedSeconds } : {}),
    }
    await delay(300)
    const updated = updateStudentLessonProgress(
      user.id,
      user.fullName,
      String(params.courseId),
      String(params.lessonId),
      progress,
    )
    if (!updated) {
      return HttpResponse.json({ title: 'Course enrollment or lesson not found', status: 404 }, { status: 404 })
    }
    return HttpResponse.json(updated)
  }),

  http.get(api('/dashboard/summary'), async ({ request }) => {
    const user = requireUser(request)
    if (!user) return unauthorized()
    await delay(400)
    const byRole: Record<string, DashboardSummary['cards']> = {
      SCHOOL_ADMIN: [
        { key: 'students', label: 'Students', value: 486, previous: 470, format: 'number' },
        { key: 'teachers', label: 'Teachers', value: 21, previous: 20, format: 'number' },
        { key: 'attendance', label: 'Attendance today', value: 88.2, previous: 86.9, format: 'percent' },
        { key: 'fees', label: 'Fees collected (month)', value: 412000, previous: 389000, format: 'currency' },
      ],
      TEACHER: [
        { key: 'classes', label: 'Assigned classes', value: 4, previous: null, format: 'number' },
        { key: 'students', label: 'Students', value: 162, previous: null, format: 'number' },
        { key: 'pending', label: 'Submissions to grade', value: 37, previous: 52, format: 'number' },
        { key: 'attendance', label: 'Class attendance (7 days)', value: 90.1, previous: 88.4, format: 'percent' },
      ],
      STUDENT: [
        { key: 'courses', label: 'Active courses', value: 6, previous: null, format: 'number' },
        { key: 'progress', label: 'Overall progress', value: 64, previous: 58, format: 'percent' },
        { key: 'watch', label: 'Hours watched (30 days)', value: 21, previous: 17, format: 'hours' },
        { key: 'attendance', label: 'My attendance', value: 93.5, previous: 91, format: 'percent' },
      ],
      PARENT: [
        { key: 'attendance', label: "Aditya's attendance", value: 93.5, previous: 91, format: 'percent' },
        { key: 'progress', label: 'Course progress', value: 64, previous: 58, format: 'percent' },
        { key: 'score', label: 'Latest exam score', value: 78, previous: 72, format: 'percent' },
        { key: 'pending', label: 'Assignments due', value: 2, previous: null, format: 'number' },
      ],
    }
    const body: DashboardSummary = {
      title: `Hello, ${user.fullName.split(' ')[0]}`,
      subtitle: user.schoolName,
      cards: byRole[user.role] ?? [],
      generatedAt: formatISO(new Date()),
    }
    return HttpResponse.json(body)
  }),
]

// ---- Public website (dev mocks; start empty so nothing invented is shown) ----
interface MockEnquiry { id: string; status: string; reviewNote: string | null; reviewedBy: string | null; reviewedAt: string | null; createdAt: string; [k: string]: unknown }
const mockEnquiries: MockEnquiry[] = []
const mockNotices: Array<Record<string, unknown>> = []
const mockEvents: Array<Record<string, unknown>> = []

handlers.push(
  http.get(api('/public/schools'), () =>
    HttpResponse.json(
      schools.filter((s) => s.status === 'ACTIVE').map(({ id, name, city, district, state, board, phone }) => ({
        id, name, city, district, state, board, phone, email: `${id}@example.invalid`,
      })),
    ),
  ),
  http.get(api('/public/notices'), () => HttpResponse.json(mockNotices)),
  http.get(api('/public/events'), () => HttpResponse.json(mockEvents)),
  http.post(api('/public/partner-enquiries'), async ({ request }) => {
    const body = (await request.json()) as Record<string, unknown>
    mockEnquiries.unshift({ ...body, id: `enq_${mockEnquiries.length + 1}`, status: 'NEW', reviewNote: null, reviewedBy: null, reviewedAt: null, createdAt: new Date().toISOString() })
    return new HttpResponse(null, { status: 201 })
  }),
  http.get(api('/partner-enquiries'), ({ request }) => {
    const status = new URL(request.url).searchParams.get('status')
    return HttpResponse.json(status ? mockEnquiries.filter((e) => e.status === status) : mockEnquiries)
  }),
  http.patch(api('/partner-enquiries/:id'), async ({ params, request }) => {
    const body = (await request.json()) as { status: string; note?: string }
    const enquiry = mockEnquiries.find((e) => e.id === params.id)
    if (!enquiry) return HttpResponse.json({ title: 'Not found', status: 404 }, { status: 404 })
    Object.assign(enquiry, { status: body.status, reviewNote: body.note ?? null, reviewedBy: 'Arun Kumar', reviewedAt: new Date().toISOString() })
    return new HttpResponse(null, { status: 204 })
  }),
  http.post(api('/notices'), async ({ request }) => {
    const body = (await request.json()) as Record<string, unknown>
    mockNotices.unshift({ ...body, id: `n_${Date.now()}`, schoolName: null, publishedAt: new Date().toISOString() })
    return new HttpResponse(null, { status: 201 })
  }),
  http.delete(api('/notices/:id'), ({ params }) => {
    const i = mockNotices.findIndex((n) => n.id === params.id)
    if (i >= 0) mockNotices.splice(i, 1)
    return new HttpResponse(null, { status: 204 })
  }),
  http.post(api('/events'), async ({ request }) => {
    const body = (await request.json()) as Record<string, unknown>
    mockEvents.unshift({ ...body, id: `e_${Date.now()}`, location: body.location ?? null, endsOn: body.endsOn ?? null, schoolName: null })
    return new HttpResponse(null, { status: 201 })
  }),
  http.delete(api('/events/:id'), ({ params }) => {
    const i = mockEvents.findIndex((e) => e.id === params.id)
    if (i >= 0) mockEvents.splice(i, 1)
    return new HttpResponse(null, { status: 204 })
  }),
)
