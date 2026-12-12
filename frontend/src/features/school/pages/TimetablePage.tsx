import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { PageHeader } from '@/components/common/PageHeader'
import { EmptyState, ErrorState } from '@/components/common/States'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Field } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { usePermission } from '@/hooks/usePermission'
import { errorMessage } from '@/services/http/apiError'
import { useAuthStore } from '@/store/authStore'
import { ops, type TimetableEntry } from '../api'
import { FormDialog } from '../FormDialog'
import { isStaff, selectClass, useClassSelection, useStudentView, WEEKDAYS } from '../shared'

function Grid({ entries, onRemove }: { entries: TimetableEntry[]; onRemove?: (e: TimetableEntry) => void }) {
  if (entries.length === 0) return <Card><EmptyState title="No timetable yet" description="Periods appear here once the school adds them." /></Card>
  const days = [...new Set(entries.map((e) => e.weekday))]
  return (
    <div className="grid gap-4 md:grid-cols-2">
      {days.map((d) => (
        <Card key={d}>
          <CardHeader><CardTitle>{WEEKDAYS[d]}</CardTitle></CardHeader>
          <CardContent className="grid gap-2">
            {entries.filter((e) => e.weekday === d).map((e) => (
              <div key={e.id} className="flex items-center justify-between gap-3 rounded-md border p-3 text-sm">
                <div><p className="font-medium">Period {e.period}: {e.subjectName}</p>
                  <p className="text-muted-foreground">{e.startsAt}–{e.endsAt}{e.teacherName ? ` · ${e.teacherName}` : ''}</p></div>
                {onRemove && <Button variant="outline" size="icon" aria-label="Remove period" onClick={() => onRemove(e)}><Trash2 /></Button>}
              </div>
            ))}
          </CardContent>
        </Card>
      ))}
    </div>
  )
}

export function TimetablePage() {
  const role = useAuthStore((s) => s.user?.role)
  return isStaff(role) ? <StaffTimetable /> : <ViewerTimetable />
}

function ViewerTimetable() {
  const { overview, picker, noChildren } = useStudentView()
  return (
    <div className="grid gap-6">
      <PageHeader title="Timetable" description="The weekly class schedule." />
      {picker}
      {noChildren ? <Card><EmptyState title="No child linked" description="Ask the school to link your child to your account." /></Card>
        : overview.isError ? <ErrorState error={overview.error} onRetry={() => overview.refetch()} />
        : overview.isPending ? <Skeleton className="h-40 w-full" /> : <Grid entries={overview.data.timetable} />}
    </div>
  )
}

function StaffTimetable() {
  const canWrite = usePermission('class:write')
  const { schoolId, classId, picker, isSuperAdmin } = useClassSelection()
  const queryClient = useQueryClient()
  const query = useQuery({ queryKey: ['ops', 'timetable', classId], queryFn: () => ops.timetable(classId), enabled: Boolean(classId) })
  const mapped = useQuery({ queryKey: ['ops', 'classSubjects', classId], queryFn: () => ops.classSubjects(classId), enabled: Boolean(classId) && canWrite })
  const teachers = useQuery({ queryKey: ['ops', 'people', 'TEACHER', schoolId], queryFn: () => ops.people('TEACHER', isSuperAdmin ? schoolId : undefined), enabled: Boolean(schoolId) && canWrite })
  const [open, setOpen] = useState(false)
  const [f, setF] = useState({ weekday: '1', period: '1', subjectId: '', teacherId: '', startsAt: '09:00', endsAt: '09:45' })
  const [error, setError] = useState('')
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => { setF((x) => ({ ...x, [k]: e.target.value })); setError('') }

  const save = useMutation({
    mutationFn: () => ops.setPeriod(classId, { weekday: Number(f.weekday), period: Number(f.period), subjectId: f.subjectId, teacherId: f.teacherId || null, startsAt: f.startsAt, endsAt: f.endsAt }),
    onSuccess: async () => { toast.success('Timetable updated'); setOpen(false); await queryClient.invalidateQueries({ queryKey: ['ops', 'timetable'] }) },
    onError: (e) => setError(errorMessage(e)),
  })
  const remove = useMutation({
    mutationFn: (e: TimetableEntry) => ops.removePeriod(classId, e.id),
    onSuccess: async () => { toast.success('Period removed'); await queryClient.invalidateQueries({ queryKey: ['ops', 'timetable'] }) },
    onError: (e) => toast.error(errorMessage(e)),
  })

  return (
    <div className="grid gap-6">
      <PageHeader title="Timetable" description="The weekly schedule for each class."
        actions={canWrite && classId ? <Button onClick={() => { setError(''); setOpen(true) }}><Plus /> Add period</Button> : undefined} />
      {picker}
      {query.isError ? <ErrorState error={query.error} onRetry={() => query.refetch()} /> : query.isPending && classId ? <Skeleton className="h-40 w-full" />
        : <Grid entries={query.data ?? []} onRemove={canWrite ? (e) => remove.mutate(e) : undefined} />}
      <FormDialog open={open} onOpenChange={setOpen} title="Add a period" description="Setting a weekday and period that already exist replaces it." submitLabel="Save period" pending={save.isPending} error={error}
        onSubmit={() => (f.subjectId ? save.mutate() : setError('Choose a subject. Assign subjects to the class first if the list is empty.'))}>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Day"><select className={selectClass} value={f.weekday} onChange={set('weekday')}>{WEEKDAYS.slice(1).map((d, i) => <option key={d} value={i + 1}>{d}</option>)}</select></Field>
          <Field label="Period"><Input type="number" min={1} max={12} value={f.period} onChange={set('period')} /></Field>
        </div>
        <Field label="Subject" required>
          <select className={selectClass} value={f.subjectId} onChange={(e) => { const m = mapped.data?.find((x) => x.subjectId === e.target.value); setF((x) => ({ ...x, subjectId: e.target.value, teacherId: m?.teacherId ?? x.teacherId })) }}>
            <option value="">Choose subject</option>{(mapped.data ?? []).map((m) => <option key={m.subjectId} value={m.subjectId}>{m.subjectName}</option>)}
          </select>
        </Field>
        <Field label="Teacher"><select className={selectClass} value={f.teacherId} onChange={set('teacherId')}><option value="">None</option>{(teachers.data ?? []).map((t) => <option key={t.id} value={t.id}>{t.fullName}</option>)}</select></Field>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Starts"><Input type="time" value={f.startsAt} onChange={set('startsAt')} /></Field>
          <Field label="Ends"><Input type="time" value={f.endsAt} onChange={set('endsAt')} /></Field>
        </div>
      </FormDialog>
    </div>
  )
}
