import { useQuery } from '@tanstack/react-query'
import { useState, type ReactNode } from 'react'
import { useSchoolOptions } from '@/features/dashboard/hooks/useAnalytics'
import { useAuthStore } from '@/store/authStore'
import { useSchoolScope } from '@/store/schoolScopeStore'
import { ops } from './api'

export const selectClass =
  'h-10 w-full rounded-md border border-input bg-background px-3 text-sm focus-visible:outline-2 focus-visible:outline-ring'
export const WEEKDAYS = ['', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']

export function today() {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

/** School (Super Admin only) and class selection shared by every staff page. */
export function useClassSelection() {
  const user = useAuthStore((s) => s.user)
  const isSuperAdmin = user?.role === 'SUPER_ADMIN'
  const schools = useSchoolOptions(isSuperAdmin)
  const active = useSchoolScope((s) => s.schoolId)
  const [school, setSchool] = useState(active ?? '')
  const [cls, setCls] = useState('')
  const schoolId = isSuperAdmin ? school || schools.data?.[0]?.id || '' : user?.schoolId ?? ''
  const classes = useQuery({
    queryKey: ['ops', 'classes', schoolId],
    queryFn: () => ops.classes(isSuperAdmin ? schoolId : undefined),
    enabled: Boolean(schoolId),
  })
  const classId = classes.data?.some((c) => c.id === cls) ? cls : classes.data?.[0]?.id ?? ''
  const picker: ReactNode = (
    <div className="flex flex-wrap gap-2">
      {isSuperAdmin && (
        <select aria-label="School" className={`${selectClass} sm:w-72`} value={schoolId} onChange={(e) => { setSchool(e.target.value); setCls('') }}>
          {(schools.data ?? []).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
      )}
      <select aria-label="Class" className={`${selectClass} sm:w-48`} value={classId} onChange={(e) => setCls(e.target.value)}>
        {(classes.data ?? []).length === 0 && <option value="">No classes</option>}
        {(classes.data ?? []).map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
      </select>
    </div>
  )
  return { schoolId, classId, classes, picker, isSuperAdmin, user }
}

/** A student's own view, or a parent's view of the selected child. */
export function useStudentView() {
  const user = useAuthStore((s) => s.user)
  const isParent = user?.role === 'PARENT'
  const children = useQuery({ queryKey: ['ops', 'children'], queryFn: ops.children, enabled: isParent })
  const [picked, setPicked] = useState('')
  const studentId = isParent ? (children.data?.some((c) => c.id === picked) ? picked : children.data?.[0]?.id ?? '') : undefined
  const overview = useQuery({
    queryKey: ['ops', 'overview', studentId ?? 'me'],
    queryFn: () => ops.overview(studentId),
    enabled: !isParent || Boolean(studentId),
  })
  const picker: ReactNode = isParent ? (
    <select aria-label="Child" className={`${selectClass} sm:w-64`} value={studentId} onChange={(e) => setPicked(e.target.value)}>
      {(children.data ?? []).map((c) => <option key={c.id} value={c.id}>{c.fullName}{c.className ? ` (${c.className})` : ''}</option>)}
    </select>
  ) : null
  return { overview, picker, isParent, noChildren: isParent && children.isSuccess && children.data.length === 0 }
}

export const isStaff = (role?: string) => role === 'SUPER_ADMIN' || role === 'SCHOOL_ADMIN' || role === 'TEACHER'
export const fmtDate = (iso: string) => new Date(`${iso}T00:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
