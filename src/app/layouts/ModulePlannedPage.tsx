import { Construction } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { PageHeader } from '@/components/common/PageHeader'
import { EmptyState } from '@/components/common/States'

/**
 * Shown for navigation entries whose module is scheduled for a later phase.
 * Deliberately has no action buttons — nothing here pretends to work.
 */
export function ModulePlannedPage({ title, phase }: { title: string; phase: number }) {
  return (
    <div className="grid gap-6">
      <PageHeader title={title} />
      <Card>
        <EmptyState
          icon={Construction}
          title={`${title} is coming in Phase ${phase}`}
          description="The route, navigation and permissions are wired up. The screens and API integration for this module ship in its development phase."
        />
      </Card>
    </div>
  )
}
