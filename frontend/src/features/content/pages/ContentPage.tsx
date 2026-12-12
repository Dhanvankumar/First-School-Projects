import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ExternalLink } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { toast } from 'sonner'
import { PageHeader } from '@/components/common/PageHeader'
import { ErrorState } from '@/components/common/States'
import { Button } from '@/components/ui/button'
import { Input, Textarea } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { useSchoolOptions } from '@/features/dashboard/hooks/useAnalytics'
import { schoolContentApi, schoolProfileApi } from '@/features/schools/api/schoolsApi'
import { selectClass } from '@/features/school/shared'
import { errorMessage } from '@/services/http/apiError'
import { useAuthStore } from '@/store/authStore'
import { useSchoolScope } from '@/store/schoolScopeStore'
import { cn } from '@/utils/cn'
import { NoticesAdminPage } from './NoticesAdminPage'

type Tab = 'page' | 'notices'

/** Content management for one school's public presence: its page text, notices and events. */
export function ContentPage() {
  const user = useAuthStore((s) => s.user)
  const isSuperAdmin = user?.role === 'SUPER_ADMIN'
  const active = useSchoolScope((s) => s.schoolId)
  const enter = useSchoolScope((s) => s.enter)
  const options = useSchoolOptions(isSuperAdmin)
  const schoolId = isSuperAdmin ? active ?? options.data?.[0]?.id ?? '' : user?.schoolId ?? ''
  const [tab, setTab] = useState<Tab>('page')

  return (
    <div className="grid gap-6">
      <PageHeader
        title="Website content"
        description="Manage what the public sees for this school: its page, notices and events."
        actions={
          <>
            {isSuperAdmin && (
              <select aria-label="School" className={`${selectClass} sm:w-64`} value={schoolId} onChange={(e) => enter(e.target.value)}>
                {(options.data ?? []).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            )}
            {schoolId && (
              <Button asChild variant="outline">
                <Link to={`/schools/${schoolId}`} target="_blank"><ExternalLink /> View public page</Link>
              </Button>
            )}
          </>
        }
      />
      <div role="tablist" aria-label="Content sections" className="flex gap-2 border-b">
        {([['page', 'School page'], ['notices', 'Notices & events']] as const).map(([key, label]) => (
          <button
            key={key}
            role="tab"
            type="button"
            aria-selected={tab === key}
            onClick={() => setTab(key)}
            className={cn(
              '-mb-px cursor-pointer border-b-2 px-4 py-2 text-sm font-medium',
              tab === key ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground',
            )}
          >
            {label}
          </button>
        ))}
      </div>
      {tab === 'page' ? <SchoolPageEditor key={schoolId} schoolId={schoolId} /> : <NoticesAdminPage />}
    </div>
  )
}

function SchoolPageEditor({ schoolId }: { schoolId: string }) {
  const queryClient = useQueryClient()
  const school = useQuery({ queryKey: ['schools', 'profile', schoolId], queryFn: () => schoolProfileApi.get(schoolId), enabled: Boolean(schoolId) })
  const [tagline, setTagline] = useState('')
  const [about, setAbout] = useState('')
  useEffect(() => {
    if (school.data) { setTagline(school.data.tagline ?? ''); setAbout(school.data.about ?? '') }
  }, [school.data])
  const save = useMutation({
    mutationFn: () => schoolContentApi.updateProfile(schoolId, { tagline, about }),
    onSuccess: async () => {
      toast.success('School page saved')
      await queryClient.invalidateQueries({ queryKey: ['schools'] })
      await queryClient.invalidateQueries({ queryKey: ['public'] })
    },
    onError: (e) => toast.error(errorMessage(e)),
  })

  if (!schoolId) return <p className="text-sm text-muted-foreground">Choose a school to edit its page.</p>
  if (school.isError) return <ErrorState error={school.error} onRetry={() => school.refetch()} />
  if (!school.data) return <Skeleton className="h-64 w-full" />

  return (
    <form
      className="grid max-w-2xl gap-4 rounded-2xl border bg-card p-5"
      onSubmit={(e) => { e.preventDefault(); save.mutate() }}
    >
      <label className="grid gap-1.5 text-sm font-medium">
        Tagline
        <Input value={tagline} maxLength={160} onChange={(e) => setTagline(e.target.value)} placeholder="One line shown on the home page card" />
        <span className="text-xs font-normal text-muted-foreground">{tagline.length}/160</span>
      </label>
      <label className="grid gap-1.5 text-sm font-medium">
        About the school
        <Textarea value={about} rows={8} maxLength={4000} onChange={(e) => setAbout(e.target.value)} placeholder="Describe the school: classes offered, teachers, facilities, timings…" />
        <span className="text-xs font-normal text-muted-foreground">{about.length}/4000</span>
      </label>
      <div><Button type="submit" loading={save.isPending}>Save page</Button></div>
    </form>
  )
}
