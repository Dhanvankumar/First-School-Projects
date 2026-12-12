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
import { usePermission } from '@/hooks/usePermission'
import { errorMessage } from '@/services/http/apiError'
import { ops } from '../api'
import { FormDialog } from '../FormDialog'
import { selectClass, useClassSelection } from '../shared'

export function SubjectsPage() {
  const canWrite = usePermission('class:write')
  const { schoolId, classId, picker, isSuperAdmin } = useClassSelection()
  const queryClient = useQueryClient()
  const school = isSuperAdmin ? schoolId : undefined
  const subjects = useQuery({ queryKey: ['ops', 'subjects', schoolId], queryFn: () => ops.subjects(school), enabled: Boolean(schoolId) })
  const teachers = useQuery({ queryKey: ['ops', 'people', 'TEACHER', schoolId], queryFn: () => ops.people('TEACHER', school), enabled: Boolean(schoolId) })
  const mapped = useQuery({ queryKey: ['ops', 'classSubjects', classId], queryFn: () => ops.classSubjects(classId), enabled: Boolean(classId) })
  const [addOpen, setAddOpen] = useState(false)
  const [name, setName] = useState('')
  const [nameError, setNameError] = useState('')
  const [subjectId, setSubjectId] = useState('')
  const [teacherId, setTeacherId] = useState('')
  const refresh = () => queryClient.invalidateQueries({ queryKey: ['ops'] })
  const fail = (e: unknown) => toast.error(errorMessage(e))

  const create = useMutation({
    mutationFn: () => ops.createSubject(name.trim(), school),
    onSuccess: async () => { toast.success('Subject added'); setName(''); setAddOpen(false); await refresh() },
    onError: (e) => setNameError(errorMessage(e)),
  })
  const assign = useMutation({
    mutationFn: () => ops.assignSubject(classId, subjectId, teacherId || null),
    onSuccess: async () => { toast.success('Subject assigned to class'); await refresh() },
    onError: fail,
  })
  const unassign = useMutation({
    mutationFn: (id: string) => ops.unassignSubject(classId, id),
    onSuccess: async () => { toast.success('Subject removed from class'); await refresh() },
    onError: fail,
  })

  return (
    <div className="grid gap-6">
      <PageHeader title="Subjects" description="The subjects your school teaches, and who teaches each one in every class."
        actions={canWrite ? <Button onClick={() => { setNameError(''); setAddOpen(true) }}><Plus /> Add subject</Button> : undefined} />
      {picker}
      {subjects.isError ? <ErrorState error={subjects.error} onRetry={() => subjects.refetch()} /> : (
        <Card>
          <CardHeader><CardTitle>School subjects</CardTitle></CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            {subjects.data?.length === 0 && <p className="text-sm text-muted-foreground">No subjects yet.</p>}
            {subjects.data?.map((s) => <span key={s.id} className="rounded-full border px-3 py-1 text-sm">{s.name}</span>)}
          </CardContent>
        </Card>
      )}
      <Card>
        <CardHeader><CardTitle>Subjects in this class</CardTitle></CardHeader>
        <CardContent className="grid gap-4">
          {!classId ? <EmptyState title="Create a class first" /> : mapped.isError ? <ErrorState error={mapped.error} onRetry={() => mapped.refetch()} /> : (
            <>
              {mapped.data?.length === 0 && <p className="text-sm text-muted-foreground">No subjects assigned to this class yet.</p>}
              {mapped.data?.map((m) => (
                <div key={m.subjectId} className="flex items-center justify-between gap-3 rounded-md border p-3 text-sm">
                  <div><p className="font-medium">{m.subjectName}</p><p className="text-muted-foreground">{m.teacherName ?? 'No teacher assigned'}</p></div>
                  {canWrite && <Button variant="outline" size="icon" aria-label={`Remove ${m.subjectName}`} onClick={() => unassign.mutate(m.subjectId)}><Trash2 /></Button>}
                </div>
              ))}
              {canWrite && (
                <div className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
                  <select aria-label="Subject" className={selectClass} value={subjectId} onChange={(e) => setSubjectId(e.target.value)}>
                    <option value="">Choose subject</option>
                    {(subjects.data ?? []).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                  </select>
                  <select aria-label="Teacher" className={selectClass} value={teacherId} onChange={(e) => setTeacherId(e.target.value)}>
                    <option value="">No teacher yet</option>
                    {(teachers.data ?? []).map((t) => <option key={t.id} value={t.id}>{t.fullName}</option>)}
                  </select>
                  <Button disabled={!subjectId} loading={assign.isPending} onClick={() => assign.mutate()}>Assign</Button>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>
      <FormDialog open={addOpen} onOpenChange={setAddOpen} title="Add a subject" submitLabel="Add subject" pending={create.isPending}
        onSubmit={() => (name.trim().length < 2 ? setNameError('Enter a subject name') : create.mutate())}>
        <Field label="Subject name" required error={nameError}><Input value={name} onChange={(e) => { setName(e.target.value); setNameError('') }} autoFocus /></Field>
      </FormDialog>
    </div>
  )
}
