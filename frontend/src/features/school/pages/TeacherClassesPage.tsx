import { useQuery } from '@tanstack/react-query'
import { PageHeader } from '@/components/common/PageHeader'
import { EmptyState, ErrorState } from '@/components/common/States'
import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { ops } from '../api'

export function TeacherClassesPage() {
  const query = useQuery({ queryKey: ['ops', 'teaching'], queryFn: ops.teaching })
  return (
    <div className="grid gap-6">
      <PageHeader title="My classes" description="The classes and subjects you teach." />
      {query.isError ? <ErrorState error={query.error} onRetry={() => query.refetch()} /> : query.isPending ? <Skeleton className="h-32 w-full" />
        : query.data.length === 0 ? <Card><EmptyState title="No classes assigned yet" description="Your school admin assigns you to subjects in each class." /></Card> : (
          <div className="grid gap-3 sm:grid-cols-2">
            {query.data.map((c) => (
              <Card key={c.id}><CardContent className="p-4"><p className="font-semibold">{c.label}</p><p className="mt-1 text-sm text-muted-foreground">{c.subjects.join(', ')}</p></CardContent></Card>
            ))}
          </div>
        )}
    </div>
  )
}
