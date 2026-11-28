import { Activity } from 'lucide-react'
import { EmptyState, ErrorState } from '@/components/common/States'
import { Avatar } from '@/components/ui/avatar'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { ROLE_LABEL } from '@/constants/roles'
import { formatRelative } from '@/utils/format'
import { useRecentActivity } from '../hooks/useAnalytics'

export function ActivityTimeline({ schoolId }: { schoolId: string | null }) {
  const { data, isPending, isError, error, refetch } = useRecentActivity(schoolId)

  return (
    <Card className="flex flex-col">
      <CardHeader>
        <CardTitle>Recent activity</CardTitle>
        <CardDescription>Latest actions across the network, refreshed every minute</CardDescription>
      </CardHeader>
      <CardContent className="max-h-[22rem] flex-1 overflow-y-auto" tabIndex={0} aria-label="Recent activity list">
        {isPending ? (
          <div className="grid gap-4">
            {Array.from({ length: 6 }, (_, i) => (
              <div key={i} className="flex gap-3">
                <Skeleton className="size-8 rounded-full" />
                <div className="grid flex-1 gap-1.5">
                  <Skeleton className="h-3.5 w-3/4" />
                  <Skeleton className="h-3 w-1/3" />
                </div>
              </div>
            ))}
          </div>
        ) : isError ? (
          <ErrorState error={error} onRetry={() => refetch()} />
        ) : data.length === 0 ? (
          <EmptyState icon={Activity} title="No recent activity" />
        ) : (
          <ol className="relative grid gap-5 before:absolute before:top-2 before:bottom-2 before:left-4 before:w-px before:bg-border">
            {data.map((item) => (
              <li key={item.id} className="relative flex gap-3">
                <Avatar name={item.actorName} className="ring-4 ring-card" />
                <div className="min-w-0 text-sm">
                  <p className="leading-snug">
                    <span className="font-medium">{item.actorName}</span>{' '}
                    <span className="text-muted-foreground">{item.action}</span>{' '}
                    <span className="font-medium">{item.target}</span>
                  </p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {ROLE_LABEL[item.actorRole]}
                    {item.schoolName && ` · ${item.schoolName}`} ·{' '}
                    <time dateTime={item.occurredAt}>{formatRelative(item.occurredAt)}</time>
                  </p>
                </div>
              </li>
            ))}
          </ol>
        )}
      </CardContent>
    </Card>
  )
}
