import { ArrowDownRight, ArrowUpRight, type LucideIcon } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/utils/cn'
import { percentChange } from '@/utils/format'

interface StatCardProps {
  label: string
  value: string
  icon: LucideIcon
  current?: number
  previous?: number | null
  /** For metrics where a decrease is good (e.g. dropouts). */
  lowerIsBetter?: boolean
  hint?: string
}

export function StatCard({ label, value, icon: Icon, current, previous, lowerIsBetter, hint }: StatCardProps) {
  const change = current !== undefined && previous !== undefined ? percentChange(current, previous) : null
  const positive = change !== null && (lowerIsBetter ? change < 0 : change > 0)

  return (
    <Card className="p-5">
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm font-medium text-muted-foreground">{label}</p>
        <span className="flex size-9 items-center justify-center rounded-lg bg-gold-soft text-gold-foreground dark:text-gold">
          <Icon className="size-[18px]" aria-hidden />
        </span>
      </div>
      <p className="mt-2 font-display text-2xl font-bold tabular">{value}</p>
      <div className="mt-1 flex items-center gap-1.5 text-xs">
        {change !== null ? (
          <>
            <span
              className={cn(
                'inline-flex items-center gap-0.5 font-medium',
                positive ? 'text-success' : 'text-destructive',
              )}
            >
              {change >= 0 ? <ArrowUpRight className="size-3.5" /> : <ArrowDownRight className="size-3.5" />}
              {Math.abs(change).toFixed(1)}%
            </span>
            <span className="text-muted-foreground">vs previous period</span>
          </>
        ) : (
          <span className="text-muted-foreground">{hint ?? 'No earlier period to compare'}</span>
        )}
      </div>
    </Card>
  )
}

export function StatCardSkeleton() {
  return (
    <Card className="p-5">
      <div className="flex items-start justify-between">
        <Skeleton className="h-4 w-24" />
        <Skeleton className="size-9 rounded-lg" />
      </div>
      <Skeleton className="mt-3 h-7 w-20" />
      <Skeleton className="mt-2 h-3 w-32" />
    </Card>
  )
}
