import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { toast } from 'sonner'
import { PageHeader } from '@/components/common/PageHeader'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Textarea } from '@/components/ui/input'
import { adminContentApi } from '@/features/public/api/publicApi'
import type { EnquiryStatus } from '@/features/public/types'

const FILTERS: Array<{ label: string; value: EnquiryStatus | undefined }> = [
  { label: 'New', value: 'NEW' },
  { label: 'Approved', value: 'APPROVED' },
  { label: 'Rejected', value: 'REJECTED' },
  { label: 'All', value: undefined },
]

export function PartnerEnquiriesPage() {
  const [status, setStatus] = useState<EnquiryStatus | undefined>('NEW')
  const [notes, setNotes] = useState<Record<string, string>>({})
  const queryClient = useQueryClient()
  const query = useQuery({ queryKey: ['partner-enquiries', status ?? 'all'], queryFn: () => adminContentApi.enquiries(status) })
  const review = useMutation({
    mutationFn: ({ id, decision }: { id: string; decision: 'APPROVED' | 'REJECTED' }) =>
      adminContentApi.review(id, decision, notes[id]?.trim() || undefined),
    onSuccess: (_, { decision }) => {
      toast.success(decision === 'APPROVED' ? 'Enquiry approved' : 'Enquiry rejected', {
        description: decision === 'APPROVED' ? 'Register the school from the Schools page to start onboarding.' : undefined,
      })
      void queryClient.invalidateQueries({ queryKey: ['partner-enquiries'] })
    },
  })

  return (
    <div className="space-y-6">
      <PageHeader title="Partner enquiries" description="Schools that asked to join the network through the public website." />
      <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by status">
        {FILTERS.map((f) => (
          <Button key={f.label} size="sm" variant={f.value === status ? 'default' : 'outline'} onClick={() => setStatus(f.value)}>
            {f.label}
          </Button>
        ))}
      </div>
      {query.isPending && <p className="text-sm text-muted-foreground">Loading…</p>}
      {query.isError && <p className="text-sm text-destructive">{query.error.message}</p>}
      {query.data?.length === 0 && <p className="text-sm text-muted-foreground">No enquiries here.</p>}
      <div className="grid gap-4">
        {query.data?.map((e) => (
          <Card key={e.id}>
            <CardContent className="space-y-3 p-5">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h3 className="font-semibold">{e.schoolName}</h3>
                  <p className="text-sm text-muted-foreground">{e.city}, {e.district}, {e.state} · {e.studentCount} students</p>
                </div>
                <Badge variant={e.status === 'APPROVED' ? 'success' : e.status === 'REJECTED' ? 'destructive' : 'secondary'}>{e.status}</Badge>
              </div>
              <p className="text-sm">
                {e.principalName} · <a className="underline" href={`tel:${e.phone}`}>{e.phone}</a> · <a className="underline" href={`mailto:${e.email}`}>{e.email}</a>
              </p>
              {e.infrastructure && <p className="text-sm"><span className="text-muted-foreground">Infrastructure: </span>{e.infrastructure}</p>}
              {e.message && <p className="text-sm"><span className="text-muted-foreground">Message: </span>{e.message}</p>}
              <p className="text-xs text-muted-foreground">Received {new Date(e.createdAt).toLocaleString('en-IN')}</p>
              {e.status === 'NEW' ? (
                <div className="space-y-2">
                  <Textarea aria-label="Review note" rows={2} placeholder="Note for your records (optional)" value={notes[e.id] ?? ''} onChange={(ev) => setNotes((n) => ({ ...n, [e.id]: ev.target.value }))} />
                  <div className="flex gap-2">
                    <Button size="sm" disabled={review.isPending} onClick={() => review.mutate({ id: e.id, decision: 'APPROVED' })}>Approve</Button>
                    <Button size="sm" variant="outline" disabled={review.isPending} onClick={() => review.mutate({ id: e.id, decision: 'REJECTED' })}>Reject</Button>
                  </div>
                </div>
              ) : (
                <p className="text-xs text-muted-foreground">Reviewed by {e.reviewedBy}{e.reviewNote ? ` — ${e.reviewNote}` : ''}</p>
              )}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}
