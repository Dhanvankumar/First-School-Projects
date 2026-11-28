import { CircleCheck, CircleDashed, CirclePause } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import type { SchoolStatus } from '../types'

const MAP = {
  ACTIVE: { label: 'Active', variant: 'success', icon: CircleCheck },
  SUSPENDED: { label: 'Suspended', variant: 'destructive', icon: CirclePause },
  PENDING: { label: 'Pending', variant: 'warning', icon: CircleDashed },
} as const

/** Status is shown with icon + label, never color alone. */
export function SchoolStatusBadge({ status }: { status: SchoolStatus }) {
  const { label, variant, icon: Icon } = MAP[status]
  return (
    <Badge variant={variant}>
      <Icon aria-hidden /> {label}
    </Badge>
  )
}
