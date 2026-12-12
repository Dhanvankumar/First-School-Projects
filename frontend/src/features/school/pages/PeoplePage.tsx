import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Plus, Search } from 'lucide-react'
import { useState } from 'react'
import { Navigate, useLocation } from 'react-router'
import { toast } from 'sonner'
import { PageHeader } from '@/components/common/PageHeader'
import { EmptyState, ErrorState } from '@/components/common/States'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Field } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { useSchoolOptions } from '@/features/dashboard/hooks/useAnalytics'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import { usePermission } from '@/hooks/usePermission'
import { ApiError, errorMessage } from '@/services/http/apiError'
import { useAuthStore } from '@/store/authStore'
import { useSchoolScope } from '@/store/schoolScopeStore'
import { ops, type Person } from '../api'
import { FormDialog } from '../FormDialog'
import { selectClass } from '../shared'

const KINDS = {
  students: { role: 'STUDENT', title: 'Students', one: 'student' },
  teachers: { role: 'TEACHER', title: 'Teachers', one: 'teacher' },
  parents: { role: 'PARENT', title: 'Parents', one: 'parent' },
  admins: { role: 'SCHOOL_ADMIN', title: 'School administrators', one: 'school administrator' },
} as const

/** One page for every kind of person; the route decides which. */
export function PeoplePage() {
  const slug = useLocation().pathname.split('/').pop() as keyof typeof KINDS
  const kind = KINDS[slug] ?? KINDS.students
  const user = useAuthStore((s) => s.user)
  const isSuperAdmin = user?.role === 'SUPER_ADMIN'
  const canRead = usePermission(kind.role === 'TEACHER' ? 'teacher:read' : 'student:read')
  const canWrite = usePermission(kind.role === 'TEACHER' ? 'teacher:write' : 'student:write') && (kind.role !== 'SCHOOL_ADMIN' || isSuperAdmin)
  const queryClient = useQueryClient()
  const schools = useSchoolOptions(isSuperAdmin)
  const [school, setSchool] = useState(useSchoolScope.getState().schoolId ?? '')
  const [search, setSearch] = useState('')
  const q = useDebouncedValue(search, 250).trim().toLowerCase()
  const [open, setOpen] = useState(false)
  const [linking, setLinking] = useState<Person | null>(null)
  const schoolId = isSuperAdmin ? school : user?.schoolId ?? ''

  const query = useQuery({
    queryKey: ['ops', 'people', kind.role, schoolId],
    queryFn: () => ops.people(kind.role, schoolId || undefined),
    enabled: canRead,
  })
  const toggle = useMutation({
    mutationFn: (p: { id: string; enabled: boolean }) => ops.updatePerson(p.id, { enabled: p.enabled }),
    onSuccess: async () => { toast.success('Account updated'); await queryClient.invalidateQueries({ queryKey: ['ops', 'people'] }) },
    onError: (e) => toast.error(errorMessage(e)),
  })

  if (!canRead) return <Navigate to="/403" replace />
  const rows = (query.data ?? []).filter((p) => !q || p.fullName.toLowerCase().includes(q) || p.email.toLowerCase().includes(q))

  return (
    <div className="grid gap-6">
      <PageHeader
        title={kind.title}
        description={isSuperAdmin ? 'Across the network, or filter by school.' : 'At your school.'}
        actions={canWrite ? <Button onClick={() => setOpen(true)}><Plus /> Add {kind.one}</Button> : undefined}
      />
      <div className="flex flex-wrap gap-3">
        <div className="relative min-w-60 flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <Input aria-label="Search" placeholder="Search by name or email" className="pl-9" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        {isSuperAdmin && (
          <select aria-label="School" className={`${selectClass} sm:w-72`} value={school} onChange={(e) => setSchool(e.target.value)}>
            <option value="">All schools</option>
            {(schools.data ?? []).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        )}
      </div>

      {query.isError ? <ErrorState error={query.error} onRetry={() => query.refetch()} /> : query.isPending ? (
        <Skeleton className="h-48 w-full" />
      ) : rows.length === 0 ? (
        <Card><EmptyState title={`No ${kind.title.toLowerCase()} found`} description={canWrite ? `Add the first ${kind.one} to get started.` : undefined} /></Card>
      ) : (
        <Card className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="border-b text-left text-xs uppercase text-muted-foreground">
              <tr><th className="p-3">Name</th><th className="p-3">Email</th>{isSuperAdmin && <th className="p-3">School</th>}
                {kind.role === 'STUDENT' && <th className="p-3">Class</th>}{kind.role === 'PARENT' && <th className="p-3">Children</th>}
                <th className="p-3">Status</th>{canWrite && <th className="p-3" />}</tr>
            </thead>
            <tbody>
              {rows.map((p) => (
                <tr key={p.id} className="border-b last:border-0">
                  <td className="p-3 font-medium">{p.fullName}</td>
                  <td className="p-3 text-muted-foreground">{p.email}</td>
                  {isSuperAdmin && <td className="p-3">{p.schoolName}</td>}
                  {kind.role === 'STUDENT' && <td className="p-3">{p.className ?? '—'}</td>}
                  {kind.role === 'PARENT' && <td className="p-3">{p.children.join(', ') || '—'}</td>}
                  <td className="p-3"><Badge variant={p.enabled ? 'secondary' : 'outline'}>{p.enabled ? 'Active' : 'Inactive'}</Badge></td>
                  {canWrite && (
                    <td className="p-3 text-right">
                      {kind.role === 'PARENT' && <Button variant="outline" size="sm" className="mr-2" onClick={() => setLinking(p)}>Link child</Button>}
                      <Button variant="outline" size="sm" disabled={toggle.isPending || p.id === user?.id}
                        onClick={() => toggle.mutate({ id: p.id, enabled: !p.enabled })}>{p.enabled ? 'Deactivate' : 'Activate'}</Button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
      {linking && <LinkChildDialog parent={linking} onClose={() => setLinking(null)} />}
      {canWrite && <AddPersonDialog open={open} onOpenChange={setOpen} role={kind.role} one={kind.one} isSuperAdmin={isSuperAdmin} defaultSchool={school} />}
    </div>
  )
}

function AddPersonDialog({ open, onOpenChange, role, one, isSuperAdmin, defaultSchool }: {
  open: boolean; onOpenChange: (o: boolean) => void; role: string; one: string; isSuperAdmin: boolean; defaultSchool: string
}) {
  const user = useAuthStore((s) => s.user)
  const queryClient = useQueryClient()
  const schools = useSchoolOptions(isSuperAdmin && open)
  const [form, setForm] = useState({ fullName: '', email: '', phone: '', password: '', schoolId: '', classId: '', childId: '' })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const set = (k: keyof typeof form) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [k]: e.target.value }))
  const schoolId = isSuperAdmin ? form.schoolId || defaultSchool || schools.data?.[0]?.id || '' : user?.schoolId ?? ''
  const classes = useQuery({ queryKey: ['ops', 'classes', schoolId], queryFn: () => ops.classes(isSuperAdmin ? schoolId : undefined), enabled: open && role === 'STUDENT' && Boolean(schoolId) })
  const students = useQuery({ queryKey: ['ops', 'people', 'STUDENT', schoolId], queryFn: () => ops.people('STUDENT', schoolId || undefined), enabled: open && role === 'PARENT' && Boolean(schoolId) })

  const create = useMutation({
    mutationFn: () => ops.createPerson({
      role, fullName: form.fullName, email: form.email, phone: form.phone || null, password: form.password,
      schoolId: isSuperAdmin ? schoolId : null, classId: form.classId || null, childId: form.childId || null,
    }),
    onSuccess: async () => {
      toast.success(`${one[0]!.toUpperCase()}${one.slice(1)} added`)
      await queryClient.invalidateQueries({ queryKey: ['ops'] })
      setForm({ fullName: '', email: '', phone: '', password: '', schoolId: '', classId: '', childId: '' })
      onOpenChange(false)
    },
    onError: (e) => {
      if (e instanceof ApiError && Object.keys(e.fieldErrors).length) setErrors(Object.fromEntries(Object.entries(e.fieldErrors).map(([k, v]) => [k, v[0] ?? ''])))
      else toast.error(errorMessage(e))
    },
  })

  const submit = () => {
    const next: Record<string, string> = {}
    if (form.fullName.trim().length < 2) next.fullName = 'Enter a full name'
    if (!/^\S+@\S+\.\S+$/.test(form.email)) next.email = 'Enter a valid email address'
    if (form.password.length < 8 || !/[A-Za-z]/.test(form.password) || !/\d/.test(form.password)) next.password = 'Use at least 8 characters with letters and a number'
    setErrors(next)
    if (Object.keys(next).length === 0) create.mutate()
  }

  return (
    <FormDialog open={open} onOpenChange={onOpenChange} title={`Add ${one}`} description="They can sign in with this email and the password you set." submitLabel={`Add ${one}`} pending={create.isPending} onSubmit={submit}>
      {isSuperAdmin && (
        <Field label="School" required error={errors.schoolId}>
          <select className={selectClass} value={schoolId} onChange={set('schoolId')}>
            {(schools.data ?? []).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </Field>
      )}
      <Field label="Full name" required error={errors.fullName}><Input value={form.fullName} onChange={set('fullName')} /></Field>
      <Field label="Email" required error={errors.email}><Input type="email" value={form.email} onChange={set('email')} /></Field>
      <Field label="Phone" error={errors.phone}><Input value={form.phone} onChange={set('phone')} /></Field>
      <Field label="Initial password" required error={errors.password} hint="Share it with them; at least 8 characters with a number."><Input type="text" autoComplete="off" value={form.password} onChange={set('password')} /></Field>
      {role === 'STUDENT' && (
        <Field label="Class" error={errors.classId}>
          <select className={selectClass} value={form.classId} onChange={set('classId')}>
            <option value="">No class yet</option>
            {(classes.data ?? []).map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
          </select>
        </Field>
      )}
      {role === 'PARENT' && (
        <Field label="Child" error={errors.childId}>
          <select className={selectClass} value={form.childId} onChange={set('childId')}>
            <option value="">No child linked yet</option>
            {(students.data ?? []).map((s) => <option key={s.id} value={s.id}>{s.fullName}{s.className ? ` (${s.className})` : ''}</option>)}
          </select>
        </Field>
      )}
    </FormDialog>
  )
}

export function LinkChildDialog({ parent, onClose }: { parent: { id: string; fullName: string; schoolId: string }; onClose: () => void }) {
  const queryClient = useQueryClient()
  const user = useAuthStore((s) => s.user)
  const students = useQuery({ queryKey: ['ops', 'people', 'STUDENT', parent.schoolId], queryFn: () => ops.people('STUDENT', user?.role === 'SUPER_ADMIN' ? parent.schoolId : undefined) })
  const [studentId, setStudentId] = useState('')
  const [error, setError] = useState('')
  const link = useMutation({
    mutationFn: () => ops.linkChild(parent.id, studentId),
    onSuccess: async () => { toast.success('Child linked'); await queryClient.invalidateQueries({ queryKey: ['ops', 'people'] }); onClose() },
    onError: (e) => setError(errorMessage(e)),
  })
  return (
    <FormDialog open onOpenChange={(o) => !o && onClose()} title={`Link a child to ${parent.fullName}`} submitLabel="Link child" pending={link.isPending} error={error}
      onSubmit={() => (studentId ? link.mutate() : setError('Choose a student'))}>
      <Field label="Student" required>
        <select className={selectClass} value={studentId} onChange={(e) => { setStudentId(e.target.value); setError('') }}>
          <option value="">Choose student</option>
          {(students.data ?? []).map((s) => <option key={s.id} value={s.id}>{s.fullName}{s.className ? ` (${s.className})` : ''}</option>)}
        </select>
      </Field>
    </FormDialog>
  )
}
