import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { toast } from 'sonner'
import { PageHeader } from '@/components/common/PageHeader'
import { EmptyState, ErrorState } from '@/components/common/States'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { usePermission } from '@/hooks/usePermission'
import { errorMessage } from '@/services/http/apiError'
import { useAuthStore } from '@/store/authStore'
import { ops } from '../api'
import { fmtDate, isStaff, today, useClassSelection, useStudentView } from '../shared'

const OPTIONS = [['PRESENT', 'Present'], ['LATE', 'Late'], ['ABSENT', 'Absent']] as const

export function AttendancePage() {
  const role = useAuthStore((s) => s.user?.role)
  return isStaff(role) ? <StaffAttendance /> : <ViewerAttendance />
}

function StaffAttendance() {
  const canWrite = usePermission('attendance:write')
  const { classId, picker } = useClassSelection()
  const queryClient = useQueryClient()
  const [date, setDate] = useState(today())
  const [edits, setEdits] = useState<Record<string, string>>({})
  const query = useQuery({ queryKey: ['ops', 'attendance', classId, date], queryFn: () => ops.attendance(classId, date), enabled: Boolean(classId) && Boolean(date) })
  const rows = query.data ?? []
  const statusOf = (id: string, saved: string | null) => edits[id] ?? saved ?? ''

  const save = useMutation({
    mutationFn: () => ops.markAttendance(classId, date, rows.map((r) => ({ studentId: r.studentId, status: statusOf(r.studentId, r.status) })).filter((r) => r.status)),
    onSuccess: async () => { toast.success('Attendance saved'); setEdits({}); await queryClient.invalidateQueries({ queryKey: ['ops', 'attendance'] }) },
    onError: (e) => toast.error(errorMessage(e)),
  })
  const markAll = (status: string) => setEdits(Object.fromEntries(rows.map((r) => [r.studentId, status])))

  return (
    <div className="grid gap-6">
      <PageHeader title="Attendance" description="Mark who was present in class." />
      <div className="flex flex-wrap items-center gap-2">
        {picker}
        <Input aria-label="Date" type="date" max={today()} className="w-44" value={date} onChange={(e) => { setDate(e.target.value); setEdits({}) }} />
        {canWrite && rows.length > 0 && <Button variant="outline" onClick={() => markAll('PRESENT')}>Mark all present</Button>}
      </div>
      {query.isError ? <ErrorState error={query.error} onRetry={() => query.refetch()} /> : query.isPending && classId ? <Skeleton className="h-48 w-full" />
        : rows.length === 0 ? <Card><EmptyState title="No students in this class" /></Card> : (
          <Card><CardContent className="grid gap-2 p-4">
            {rows.map((r) => (
              <div key={r.studentId} className="flex flex-wrap items-center justify-between gap-2 border-b py-2 last:border-0">
                <span className="font-medium">{r.studentName}</span>
                <div role="radiogroup" aria-label={`Attendance for ${r.studentName}`} className="flex gap-1">
                  {OPTIONS.map(([value, label]) => (
                    <Button key={value} size="sm" role="radio" aria-checked={statusOf(r.studentId, r.status) === value} disabled={!canWrite}
                      variant={statusOf(r.studentId, r.status) === value ? 'default' : 'outline'} onClick={() => setEdits((x) => ({ ...x, [r.studentId]: value }))}>{label}</Button>
                  ))}
                </div>
              </div>
            ))}
            {canWrite && <div className="pt-2"><Button loading={save.isPending} disabled={rows.every((r) => !statusOf(r.studentId, r.status))} onClick={() => save.mutate()}>Save attendance</Button></div>}
          </CardContent></Card>
        )}
    </div>
  )
}

function ViewerAttendance() {
  const { overview, picker, noChildren } = useStudentView()
  const a = overview.data?.attendance
  return (
    <div className="grid gap-6">
      <PageHeader title="Attendance" description="Days present, late and absent." />
      {picker}
      {noChildren ? <Card><EmptyState title="No child linked" description="Ask the school to link your child to your account." /></Card>
        : overview.isError ? <ErrorState error={overview.error} onRetry={() => overview.refetch()} />
        : !a ? <Skeleton className="h-40 w-full" /> : a.total === 0 ? <Card><EmptyState title="No attendance recorded yet" /></Card> : (
          <>
            <div className="grid gap-3 sm:grid-cols-4">
              {[['Attendance', `${a.percentage}%`], ['Present', a.present], ['Late', a.late], ['Absent', a.absent]].map(([l, v]) => (
                <Card key={l}><CardContent className="p-4"><p className="text-sm text-muted-foreground">{l}</p><p className="text-2xl font-bold">{v}</p></CardContent></Card>
              ))}
            </div>
            <Card><CardContent className="grid gap-1 p-4">
              {a.recent.map((d) => (
                <div key={d.date} className="flex items-center justify-between border-b py-2 text-sm last:border-0">
                  <span>{fmtDate(d.date)}</span><Badge variant={d.status === 'ABSENT' ? 'outline' : 'secondary'}>{d.status[0]}{d.status.slice(1).toLowerCase()}</Badge>
                </div>
              ))}
            </CardContent></Card>
          </>
        )}
    </div>
  )
}
