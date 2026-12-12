import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Plus } from 'lucide-react'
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
import { ops, type ExamItem } from '../api'
import { FormDialog } from '../FormDialog'
import { fmtDate, isStaff, selectClass, today, useClassSelection, useStudentView } from '../shared'

export function ExamsPage() {
  const role = useAuthStore((s) => s.user?.role)
  return isStaff(role) ? <StaffExams /> : <ViewerExams />
}

function ViewerExams() {
  const { overview, picker, noChildren } = useStudentView()
  const o = overview.data
  return (
    <div className="grid gap-6">
      <PageHeader title="Examinations & results" description="Upcoming exams and marks." />
      {picker}
      {noChildren ? <Card><EmptyState title="No child linked" /></Card> : overview.isError ? <ErrorState error={overview.error} onRetry={() => overview.refetch()} />
        : !o ? <Skeleton className="h-40 w-full" /> : (
          <>
            <Card><CardHeader><CardTitle>Upcoming</CardTitle></CardHeader><CardContent className="grid gap-2">
              {o.upcomingExams.length === 0 && <p className="text-sm text-muted-foreground">No exams scheduled.</p>}
              {o.upcomingExams.map((e) => <div key={e.id} className="flex justify-between rounded-md border p-3 text-sm"><span className="font-medium">{e.name}{e.subjectName ? ` · ${e.subjectName}` : ''}</span><span>{fmtDate(e.examDate)} · {e.maxMarks} marks</span></div>)}
            </CardContent></Card>
            <Card><CardHeader><CardTitle>Results</CardTitle></CardHeader><CardContent className="grid gap-2">
              {o.results.length === 0 && <p className="text-sm text-muted-foreground">No results published yet.</p>}
              {o.results.map((r) => (
                <div key={r.examName + r.examDate} className="flex justify-between rounded-md border p-3 text-sm">
                  <span className="font-medium">{r.examName}{r.subjectName ? ` · ${r.subjectName}` : ''}</span>
                  <span>{r.marks} / {r.maxMarks} ({Math.round((r.marks * 100) / r.maxMarks)}%)</span>
                </div>
              ))}
            </CardContent></Card>
          </>
        )}
    </div>
  )
}

function StaffExams() {
  const canWrite = usePermission('exam:write')
  const { classId, picker } = useClassSelection()
  const queryClient = useQueryClient()
  const query = useQuery({ queryKey: ['ops', 'exams', classId], queryFn: () => ops.exams(classId), enabled: Boolean(classId) })
  const mapped = useQuery({ queryKey: ['ops', 'classSubjects', classId], queryFn: () => ops.classSubjects(classId), enabled: Boolean(classId) })
  const [open, setOpen] = useState(false)
  const [f, setF] = useState({ name: '', subjectId: '', examDate: today(), maxMarks: '100' })
  const [error, setError] = useState('')
  const [marking, setMarking] = useState<ExamItem | null>(null)
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF((x) => ({ ...x, [k]: e.target.value }))

  const create = useMutation({
    mutationFn: () => ops.createExam({ classId, name: f.name.trim(), subjectId: f.subjectId || null, examDate: f.examDate, maxMarks: Number(f.maxMarks) }),
    onSuccess: async () => { toast.success('Exam scheduled'); setOpen(false); setF((x) => ({ ...x, name: '' })); await queryClient.invalidateQueries({ queryKey: ['ops', 'exams'] }) },
    onError: (e) => setError(errorMessage(e)),
  })

  return (
    <div className="grid gap-6">
      <PageHeader title="Examinations" description="Schedule exams and enter marks."
        actions={canWrite && classId ? <Button onClick={() => { setError(''); setOpen(true) }}><Plus /> Schedule exam</Button> : undefined} />
      {picker}
      {query.isError ? <ErrorState error={query.error} onRetry={() => query.refetch()} /> : query.isPending && classId ? <Skeleton className="h-40 w-full" />
        : (query.data ?? []).length === 0 ? <Card><EmptyState title="No exams yet" /></Card> : (
          <div className="grid gap-3">
            {query.data!.map((e) => (
              <Card key={e.id}><CardContent className="flex flex-wrap items-center justify-between gap-3 p-4">
                <div><p className="font-medium">{e.name}</p><p className="text-xs text-muted-foreground">{[e.subjectName, fmtDate(e.examDate), `${e.maxMarks} marks`].filter(Boolean).join(' · ')}</p></div>
                <Button variant="outline" size="sm" onClick={() => setMarking(e)}>{canWrite ? 'Enter marks' : 'View marks'}</Button>
              </CardContent></Card>
            ))}
          </div>
        )}
      <FormDialog open={open} onOpenChange={setOpen} title="Schedule an exam" submitLabel="Schedule" pending={create.isPending} error={error}
        onSubmit={() => (f.name.trim().length < 3 ? setError('Enter an exam name of at least 3 characters') : create.mutate())}>
        <Field label="Exam name" required><Input value={f.name} maxLength={120} onChange={set('name')} /></Field>
        <Field label="Subject"><select className={selectClass} value={f.subjectId} onChange={set('subjectId')}><option value="">None</option>{(mapped.data ?? []).map((m) => <option key={m.subjectId} value={m.subjectId}>{m.subjectName}</option>)}</select></Field>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Date" required><Input type="date" value={f.examDate} onChange={set('examDate')} /></Field>
          <Field label="Maximum marks" required><Input type="number" min={1} max={1000} value={f.maxMarks} onChange={set('maxMarks')} /></Field>
        </div>
      </FormDialog>
      {marking && <MarksDialog exam={marking} canWrite={canWrite} onClose={() => setMarking(null)} />}
    </div>
  )
}

function MarksDialog({ exam, canWrite, onClose }: { exam: ExamItem; canWrite: boolean; onClose: () => void }) {
  const queryClient = useQueryClient()
  const query = useQuery({ queryKey: ['ops', 'results', exam.id], queryFn: () => ops.results(exam.id) })
  const [edits, setEdits] = useState<Record<string, string>>({})
  const value = (id: string, saved: number | null) => edits[id] ?? (saved === null ? '' : String(saved))
  const save = useMutation({
    mutationFn: () => ops.saveResults(exam.id, (query.data ?? []).map((r) => {
      const v = value(r.studentId, r.marks).trim()
      return { studentId: r.studentId, marks: v === '' ? null : Number(v) }
    })),
    onSuccess: async () => { toast.success('Marks saved'); await queryClient.invalidateQueries({ queryKey: ['ops', 'results'] }); onClose() },
    onError: (e) => toast.error(errorMessage(e)),
  })
  const invalid = (query.data ?? []).some((r) => { const v = value(r.studentId, r.marks).trim(); return v !== '' && (Number.isNaN(Number(v)) || Number(v) < 0 || Number(v) > exam.maxMarks) })

  return (
    <FormDialog open onOpenChange={(o) => !o && onClose()} title={exam.name} description={`Out of ${exam.maxMarks}. Leave blank if absent or not yet marked.`}
      submitLabel={canWrite ? 'Save marks' : 'Close'} pending={save.isPending} error={invalid ? `Marks must be between 0 and ${exam.maxMarks}` : null}
      onSubmit={() => (canWrite ? !invalid && save.mutate() : onClose())}>
      {query.isPending ? <Skeleton className="h-32 w-full" /> : query.isError ? <ErrorState error={query.error} onRetry={() => query.refetch()} /> : (
        <div className="grid gap-2">
          {query.data.map((r) => (
            <div key={r.studentId} className="flex items-center justify-between gap-3 text-sm">
              <span>{r.studentName}</span>
              <Input aria-label={`Marks for ${r.studentName}`} className="w-24" inputMode="decimal" disabled={!canWrite} value={value(r.studentId, r.marks)} onChange={(e) => setEdits((x) => ({ ...x, [r.studentId]: e.target.value }))} />
            </div>
          ))}
        </div>
      )}
    </FormDialog>
  )
}
