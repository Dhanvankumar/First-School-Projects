/**
 * DEVELOPMENT FIXTURES ONLY. Generated deterministically so the UI can be built
 * before the Spring Boot API exists. Never imported by production code paths.
 */
import { addDays, differenceInCalendarDays, formatISO, parseISO, subDays, subMinutes } from 'date-fns'
import type { Permission, Role } from '@/constants/roles'
import { PERMISSIONS } from '@/constants/roles'
import type { ActivityItem, TrendPoint } from '@/features/dashboard/types'
import type { School, SchoolStatus } from '@/features/schools/types'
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

const ALL: Permission[] = [...PERMISSIONS]
const users: Record<string, AuthUser> = {
  'superadmin@asgg.in': { id: 'u_1', fullName: 'Arun Kumar', email: 'superadmin@asgg.in', role: 'SUPER_ADMIN', schoolId: null, schoolName: null, avatarUrl: null, permissions: ALL },
  'schooladmin@asgg.in': { id: 'u_2', fullName: 'Ravi Kumar', email: 'schooladmin@asgg.in', role: 'SCHOOL_ADMIN', schoolId: 'sch_001', schoolName: 'GGMS Hajipur', avatarUrl: null, permissions: ['student:read', 'student:write', 'teacher:read', 'teacher:write', 'attendance:read', 'course:read', 'assignment:read', 'exam:read', 'report:read'] },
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
