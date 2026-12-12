import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { PageHeader } from '@/components/common/PageHeader'
import { EmptyState, ErrorState } from '@/components/common/States'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Field } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { usePermission } from '@/hooks/usePermission'
import { errorMessage } from '@/services/http/apiError'
import { useAuthStore } from '@/store/authStore'
import { ops, type AssignmentItem } from '../api'
import { FormDialog } from '../FormDialog'
import { fmtDate, isStaff, selectClass, today, useClassSelection, useStudentView } from '../shared'

function List({ items, onDelete }: { items: AssignmentItem[]; onDelete?: (a: AssignmentItem) => void }) {
  if (items.length === 0) return <Card><EmptyState title="Nothing posted yet" description="Assignments and homework appear here." /></Card>
  return (
    <div className="grid gap-3">
      {items.map((a) => (
        <Card key={a.id}><CardContent className="flex items-start justify-between gap-3 p-4">
          <div className="min-w-0">
            <p className="flex flex-wrap items-center gap-2 font-medium">{a.title}<Badge variant="secondary">{a.kind === 'HOMEWORK' ? 'Homework' : 'Assignment'}</Badge></p>
            <p className="mt-1 text-xs text-muted-foreground">{[a.className, a.subjectName, `Due ${fmtDate(a.dueOn)}`, `By ${a.createdByName}`].filter(Boolean).join(' · ')}</p>
            {a.description && <p className="mt-2 whitespace-pre-line text-sm">{a.description}</p>}
          </div>
          {onDelete && <Button variant="outline" size="icon" aria-label={`Delete ${a.title}`} onClick={() => window.confirm(`Delete "${a.title}"?`) && onDelete(a)}><Trash2 /></Button>}
        </CardContent></Card>
      ))}
    </div>
  )
}

export function AssignmentsPage() {
  const role = useAuthStore((s) => s.user?.role)
  return isStaff(role) ? <StaffAssignments /> : <ViewerAssignments />
}

function ViewerAssignments() {
  const { overview, picker, noChildren } = useStudentView()
  return (
    <div className="grid gap-6">
      <PageHeader title="Assignments & homework" description="Work set for the class." />
      {picker}
      {noChildren ? <Card><EmptyState title="No child linked" /></Card> : overview.isError ? <ErrorState error={overview.error} onRetry={() => overview.refetch()} />
        : overview.isPending ? <Skeleton className="h-40 w-full" /> : <List items={overview.data.assignments} />}
    </div>
  )
}

function StaffAssignments() {
  const canWrite = usePermission('assignment:write')
  const { classId, picker } = useClassSelection()
  const queryClient = useQueryClient()
  const query = useQuery({ queryKey: ['ops', 'assignments', classId], queryFn: () => ops.assignments(classId), enabled: Boolean(classId) })
  const mapped = useQuery({ queryKey: ['ops', 'classSubjects', classId], queryFn: () => ops.classSubjects(classId), enabled: Boolean(classId) })
  const [open, setOpen] = useState(false)
  const [f, setF] = useState({ kind: 'HOMEWORK', title: '', description: '', subjectId: '', dueOn: today() })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF((x) => ({ ...x, [k]: e.target.value }))
  const refresh = () => queryClient.invalidateQueries({ queryKey: ['ops', 'assignments'] })

  const create = useMutation({
    mutationFn: () => ops.createAssignment({ classId, kind: f.kind, title: f.title.trim(), description: f.description.trim() || null, subjectId: f.subjectId || null, dueOn: f.dueOn }),
    onSuccess: async () => { toast.success('Posted'); setOpen(false); setF((x) => ({ ...x, title: '', description: '' })); await refresh() },
    onError: (e) => toast.error(errorMessage(e)),
  })
  const remove = useMutation({
    mutationFn: (a: AssignmentItem) => ops.deleteAssignment(a.id),
    onSuccess: async () => { toast.success('Deleted'); await refresh() },
    onError: (e) => toast.error(errorMessage(e)),
  })

  return (
    <div className="grid gap-6">
      <PageHeader title="Assignments & homework" description="Set work for a class."
        actions={canWrite && classId ? <Button onClick={() => { setErrors({}); setOpen(true) }}><Plus /> New</Button> : undefined} />
      {picker}
      {query.isError ? <ErrorState error={query.error} onRetry={() => query.refetch()} /> : query.isPending && classId ? <Skeleton className="h-40 w-full" />
        : <List items={query.data ?? []} onDelete={canWrite ? (a) => remove.mutate(a) : undefined} />}
      <FormDialog open={open} onOpenChange={setOpen} title="New assignment or homework" submitLabel="Post" pending={create.isPending}
        onSubmit={() => { if (f.title.trim().length < 3) setErrors({ title: 'Enter a title of at least 3 characters' }); else { setErrors({}); create.mutate() } }}>
        <Field label="Type"><select className={selectClass} value={f.kind} onChange={set('kind')}><option value="HOMEWORK">Homework</option><option value="ASSIGNMENT">Assignment</option></select></Field>
        <Field label="Title" required error={errors.title}><Input value={f.title} maxLength={160} onChange={set('title')} /></Field>
        <Field label="Details"><textarea className="min-h-24 w-full rounded-md border border-input bg-background px-3 py-2 text-sm" maxLength={2000} value={f.description} onChange={set('description')} /></Field>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Subject"><select className={selectClass} value={f.subjectId} onChange={set('subjectId')}><option value="">None</option>{(mapped.data ?? []).map((m) => <option key={m.subjectId} value={m.subjectId}>{m.subjectName}</option>)}</select></Field>
          <Field label="Due date" required><Input type="date" value={f.dueOn} onChange={set('dueOn')} /></Field>
        </div>
      </FormDialog>
    </div>
  )
}
