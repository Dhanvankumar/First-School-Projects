import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { toast } from 'sonner'
import { PageHeader } from '@/components/common/PageHeader'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input, Textarea, inputClass } from '@/components/ui/input'
import { adminContentApi } from '@/features/public/api/publicApi'
import { useSchoolsOptions, usePublicEvents, usePublicNotices } from '@/features/public/hooks/usePublicData'
import { NOTICE_CATEGORY_LABEL, type NoticeCategory } from '@/features/public/types'
import { toApiError } from '@/services/http/apiError'
import { useAuthStore } from '@/store/authStore'
import { useSchoolScope } from '@/store/schoolScopeStore'
import { cn } from '@/utils/cn'

export function NoticesAdminPage() {
  const isSuperAdmin = useAuthStore((s) => s.user?.role === 'SUPER_ADMIN')
  const queryClient = useQueryClient()
  const notices = usePublicNotices()
  const events = usePublicEvents()
  const schools = useSchoolsOptions()
  const refresh = () => queryClient.invalidateQueries({ queryKey: ['public'] })
  const onError = (e: unknown) => toast.error(toApiError(e).message)
  const [noticeErrors, setNoticeErrors] = useState<Record<string, string[]>>({})
  const [eventErrors, setEventErrors] = useState<Record<string, string[]>>({})

  const createNotice = useMutation({
    mutationFn: adminContentApi.createNotice,
    meta: { silent: true },
    onSuccess: () => { toast.success('Notice published'); void refresh() },
    onError: (e) => { setNoticeErrors(toApiError(e).fieldErrors); onError(e) },
  })
  const createEvent = useMutation({
    mutationFn: adminContentApi.createEvent,
    meta: { silent: true },
    onSuccess: () => { toast.success('Event created'); void refresh() },
    onError: (e) => { setEventErrors(toApiError(e).fieldErrors); onError(e) },
  })
  const deleteNotice = useMutation({ mutationFn: adminContentApi.deleteNotice, onSuccess: refresh })
  const deleteEvent = useMutation({ mutationFn: adminContentApi.deleteEvent, onSuccess: refresh })

  function submitNotice(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const data = new FormData(form)
    setNoticeErrors({})
    createNotice.mutate(
      {
        title: String(data.get('title')),
        body: String(data.get('body')),
        category: data.get('category') as NoticeCategory,
        schoolId: String(data.get('schoolId') ?? '') || undefined,
      },
      { onSuccess: () => form.reset() },
    )
  }

  function submitEvent(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const data = new FormData(form)
    setEventErrors({})
    createEvent.mutate(
      {
        title: String(data.get('title')),
        description: String(data.get('description')),
        location: String(data.get('location') ?? '') || undefined,
        startsOn: String(data.get('startsOn')),
        endsOn: String(data.get('endsOn') ?? '') || undefined,
        schoolId: String(data.get('schoolId') ?? '') || undefined,
      },
      { onSuccess: () => form.reset() },
    )
  }

  const err = (errors: Record<string, string[]>, key: string) =>
    errors[key] && <p role="alert" className="text-xs text-destructive">{errors[key][0]}</p>
  const select = cn(inputClass, 'h-9')
  const schoolOptions = (
    <>
      <option value="">All schools (institution-wide)</option>
      {schools.data?.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
    </>
  )

  return (
    <div className="space-y-6">
      <PageHeader title="Notices & events" description="What you publish here appears on the public Notice Board and Events pages." />
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>Publish a notice</CardTitle></CardHeader>
          <CardContent>
            <form className="space-y-3" onSubmit={submitNotice}>
              <Input name="title" aria-label="Title" placeholder="Title" required maxLength={160} />
              {err(noticeErrors, 'title')}
              <Textarea name="body" aria-label="Notice" placeholder="Write the notice" rows={4} required maxLength={4000} />
              {err(noticeErrors, 'body')}
              <select name="category" aria-label="Category" className={select} defaultValue="ANNOUNCEMENT">
                {(Object.keys(NOTICE_CATEGORY_LABEL) as NoticeCategory[]).map((k) => <option key={k} value={k}>{NOTICE_CATEGORY_LABEL[k]}</option>)}
              </select>
              {isSuperAdmin ? <select name="schoolId" aria-label="School" className={select} defaultValue={useSchoolScope.getState().schoolId ?? ''}>{schoolOptions}</select> : <p className="text-xs text-muted-foreground">Published for your school.</p>}
              <Button type="submit" disabled={createNotice.isPending}>Publish notice</Button>
            </form>
            <ul className="mt-6 divide-y text-sm">
              {notices.data?.map((n) => (
                <li key={n.id} className="flex items-start justify-between gap-3 py-2">
                  <span><strong>{n.title}</strong><br /><span className="text-muted-foreground">{NOTICE_CATEGORY_LABEL[n.category]} · {new Date(n.publishedAt).toLocaleDateString('en-IN')}{n.schoolName ? ` · ${n.schoolName}` : ''}</span></span>
                  <Button size="sm" variant="outline" disabled={deleteNotice.isPending} onClick={() => { if (window.confirm('Delete this notice?')) deleteNotice.mutate(n.id) }}>Delete</Button>
                </li>
              ))}
              {notices.data?.length === 0 && <li className="py-2 text-muted-foreground">No notices published yet.</li>}
            </ul>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Create an event</CardTitle></CardHeader>
          <CardContent>
            <form className="space-y-3" onSubmit={submitEvent}>
              <Input name="title" aria-label="Title" placeholder="Title" required maxLength={160} />
              {err(eventErrors, 'title')}
              <Textarea name="description" aria-label="Description" placeholder="Describe the event" rows={3} required maxLength={2000} />
              <Input name="location" aria-label="Location" placeholder="Location (optional)" maxLength={160} />
              <div className="grid grid-cols-2 gap-3">
                <label className="text-xs text-muted-foreground">Starts<Input name="startsOn" type="date" required /></label>
                <label className="text-xs text-muted-foreground">Ends (optional)<Input name="endsOn" type="date" /></label>
              </div>
              {err(eventErrors, 'endsOn')}
              {isSuperAdmin ? <select name="schoolId" aria-label="School" className={select} defaultValue={useSchoolScope.getState().schoolId ?? ''}>{schoolOptions}</select> : <p className="text-xs text-muted-foreground">Published for your school.</p>}
              <Button type="submit" disabled={createEvent.isPending}>Create event</Button>
            </form>
            <ul className="mt-6 divide-y text-sm">
              {events.data?.map((e) => (
                <li key={e.id} className="flex items-start justify-between gap-3 py-2">
                  <span><strong>{e.title}</strong><br /><span className="text-muted-foreground">{e.startsOn}{e.endsOn ? ` → ${e.endsOn}` : ''}{e.schoolName ? ` · ${e.schoolName}` : ''}</span></span>
                  <Button size="sm" variant="outline" disabled={deleteEvent.isPending} onClick={() => { if (window.confirm('Delete this event?')) deleteEvent.mutate(e.id) }}>Delete</Button>
                </li>
              ))}
              {events.data?.length === 0 && <li className="py-2 text-muted-foreground">No events yet.</li>}
            </ul>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
