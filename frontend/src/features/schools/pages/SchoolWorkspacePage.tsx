import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  BookOpen, Bell, Building2, CalendarCheck, Check, ClipboardList, GraduationCap, Mail, MapPin, NotebookPen,
  Phone, Users, Clock, type LucideIcon,
} from 'lucide-react'
import { useEffect } from 'react'
import { Link, Navigate, useParams } from 'react-router'
import { toast } from 'sonner'
import { ErrorState } from '@/components/common/States'
import { Skeleton } from '@/components/ui/skeleton'
import { useAuthStore } from '@/store/authStore'
import { useSchoolScope } from '@/store/schoolScopeStore'
import { errorMessage } from '@/services/http/apiError'
import { cn } from '@/utils/cn'
import { SCHOOL_THEMES, SCHOOL_THEME_KEYS, resolveSchoolTheme } from '@/utils/schoolTheme'
import { schoolProfileApi } from '../api/schoolsApi'
import { SchoolStatusBadge } from '../components/SchoolStatusBadge'

interface Module { label: string; hint: string; path: string; icon: LucideIcon }

const MODULES: Module[] = [
  { label: 'Students', hint: 'Admissions, class and account access', path: 'students', icon: GraduationCap },
  { label: 'Teachers', hint: 'Staff accounts and assignments', path: 'teachers', icon: Users },
  { label: 'Parents', hint: 'Guardian accounts linked to children', path: 'parents', icon: Users },
  { label: 'Classes & sections', hint: 'Create and organise classes', path: 'classes', icon: Building2 },
  { label: 'Subjects', hint: 'Subjects per class and their teachers', path: 'subjects', icon: BookOpen },
  { label: 'Timetable', hint: 'Weekly periods for every class', path: 'timetable', icon: Clock },
  { label: 'Attendance', hint: 'Daily attendance and percentages', path: 'attendance', icon: CalendarCheck },
  { label: 'Assignments', hint: 'Homework and submission dates', path: 'assignments', icon: NotebookPen },
  { label: 'Examinations', hint: 'Exam schedule and marks', path: 'examinations', icon: ClipboardList },
  { label: 'Notices & events', hint: 'Announcements for this school', path: 'notifications', icon: Bell },
]

/**
 * One school's control room. A Super Admin reaches it from the Schools list (`/super-admin/schools/:id`);
 * a School Admin sees their own school (`/school-admin/school`). Management pages open from here work on this school only.
 */
export function SchoolWorkspacePage() {
  const user = useAuthStore((s) => s.user)
  const params = useParams()
  const isSuperAdmin = user?.role === 'SUPER_ADMIN'
  const schoolId = isSuperAdmin ? params.schoolId ?? '' : user?.schoolId ?? ''
  const base = isSuperAdmin ? '/super-admin' : '/school-admin'
  const enter = useSchoolScope((s) => s.enter)
  const queryClient = useQueryClient()

  useEffect(() => {
    if (isSuperAdmin && schoolId) enter(schoolId)
  }, [isSuperAdmin, schoolId, enter])

  const school = useQuery({ queryKey: ['schools', 'profile', schoolId], queryFn: () => schoolProfileApi.get(schoolId), enabled: Boolean(schoolId) })
  const setTheme = useMutation({
    mutationFn: (theme: string) => schoolProfileApi.setTheme(schoolId, theme),
    onSuccess: async (_data, theme) => {
      toast.success('Theme updated')
      await queryClient.invalidateQueries({ queryKey: ['schools'] })
      await queryClient.invalidateQueries({ queryKey: ['analytics'] })
      await queryClient.invalidateQueries({ queryKey: ['public'] })
      if (!isSuperAdmin) useAuthStore.setState((s) => (s.user ? { user: { ...s.user, schoolTheme: theme } } : s))
    },
    onError: (e) => toast.error(errorMessage(e)),
  })

  if (!schoolId) return <Navigate to={base} replace />
  if (school.isError) return <ErrorState error={school.error} onRetry={() => school.refetch()} />
  if (!school.data) return <Skeleton className="h-64 w-full" />
  const s = school.data
  const current = resolveSchoolTheme(s.theme, s.id)

  return (
    <div className="grid gap-6">
      <section
        className="relative overflow-hidden rounded-3xl p-6 text-white shadow-lg sm:p-8"
        style={{ background: 'linear-gradient(135deg, var(--school-from), var(--school-to))' }}
      >
        <div className="pointer-events-none absolute -top-16 -right-10 size-64 rounded-full bg-white/15 blur-2xl" aria-hidden />
        <div className="pointer-events-none absolute -bottom-20 left-1/3 size-56 rounded-full bg-black/10 blur-2xl" aria-hidden />
        <div className="relative flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="text-xs font-semibold tracking-[0.2em] uppercase opacity-90">{s.code} · {s.board}</p>
            <h1 className="mt-1 text-3xl font-bold sm:text-4xl">{s.name}</h1>
            <p className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-1 text-sm opacity-95">
              <span className="inline-flex items-center gap-1.5"><MapPin className="size-4" aria-hidden />{s.city}, {s.district}, {s.state}</span>
              <span className="inline-flex items-center gap-1.5"><Phone className="size-4" aria-hidden />{s.phone}</span>
              {s.adminEmail && <span className="inline-flex items-center gap-1.5"><Mail className="size-4" aria-hidden />{s.adminName ?? s.adminEmail}</span>}
            </p>
          </div>
          <span className="rounded-full bg-white/90 p-0.5"><SchoolStatusBadge status={s.status} /></span>
        </div>
        <dl className="relative mt-6 grid max-w-md grid-cols-2 gap-3">
          {[['Students', s.studentCount], ['Teachers', s.teacherCount]].map(([label, value]) => (
            <div key={label} className="rounded-2xl bg-white/20 p-4 backdrop-blur-sm">
              <dt className="text-xs font-medium opacity-90">{label}</dt>
              <dd className="text-3xl font-bold tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section aria-labelledby="manage-heading">
        <h2 id="manage-heading" className="mb-3 text-lg font-semibold">Manage this school</h2>
        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {MODULES.map(({ label, hint, path, icon: Icon }) => (
            <li key={path}>
              <Link
                to={`${base}/${path}`}
                className="group flex h-full items-start gap-3 rounded-2xl border bg-card p-4 shadow-xs transition hover:-translate-y-0.5 hover:border-[var(--school-accent)] hover:shadow-md focus-visible:outline-2 focus-visible:outline-ring"
              >
                <span className="flex size-11 shrink-0 items-center justify-center rounded-xl text-white" style={{ background: 'linear-gradient(135deg, var(--school-from), var(--school-to))' }}>
                  <Icon className="size-5" aria-hidden />
                </span>
                <span className="min-w-0">
                  <span className="block font-semibold group-hover:text-[var(--school-accent)]">{label}</span>
                  <span className="block text-sm text-muted-foreground">{hint}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="theme-heading" className="rounded-2xl border bg-card p-5">
        <h2 id="theme-heading" className="text-lg font-semibold">School theme</h2>
        <p className="mt-1 text-sm text-muted-foreground">Colours used across this school's panel and its public page.</p>
        <div role="radiogroup" aria-label="School theme" className="mt-4 flex flex-wrap gap-3">
          {SCHOOL_THEME_KEYS.map((key) => {
            const t = SCHOOL_THEMES[key]
            const selected = key === current
            return (
              <button
                key={key}
                type="button"
                role="radio"
                aria-checked={selected}
                disabled={setTheme.isPending}
                onClick={() => !selected && setTheme.mutate(key)}
                className={cn(
                  'flex cursor-pointer items-center gap-2 rounded-full border py-1.5 pr-3 pl-1.5 text-sm font-medium transition hover:shadow-sm focus-visible:outline-2 focus-visible:outline-ring',
                  selected && 'border-[var(--school-accent)] ring-2 ring-[var(--school-accent)]/30',
                )}
              >
                <span className="flex size-7 items-center justify-center rounded-full text-white" style={{ background: `linear-gradient(135deg, ${t.from}, ${t.to})` }}>
                  {selected && <Check className="size-4" aria-hidden />}
                </span>
                {t.label}
              </button>
            )
          })}
        </div>
      </section>
    </div>
  )
}
