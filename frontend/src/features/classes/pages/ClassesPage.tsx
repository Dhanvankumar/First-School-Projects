import { Building2, Plus, Users } from 'lucide-react'
import { useState } from 'react'
import { Navigate } from 'react-router'
import { PageHeader } from '@/components/common/PageHeader'
import { EmptyState, ErrorState } from '@/components/common/States'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { useSchoolOptions } from '@/features/dashboard/hooks/useAnalytics'
import { usePermission } from '@/hooks/usePermission'
import { useAuthStore } from '@/store/authStore'
import { useSchoolScope } from '@/store/schoolScopeStore'
import { formatNumber } from '@/utils/format'
import { CreateClassDialog } from '../components/CreateClassDialog'
import { useSchoolClasses } from '../hooks/useClasses'

export function ClassesPage() {
  const user = useAuthStore((state) => state.user)
  const canRead = usePermission('class:read')
  const canWrite = usePermission('class:write')
  const isSuperAdmin = user?.role === 'SUPER_ADMIN'
  const schoolOptionsQuery = useSchoolOptions(isSuperAdmin)
  const schoolOptions = schoolOptionsQuery.data ?? []
  const [selectedSchoolId, setSelectedSchoolId] = useState(useSchoolScope.getState().schoolId ?? '')
  const schoolId = isSuperAdmin ? selectedSchoolId || schoolOptions[0]?.id || '' : user?.schoolId ?? ''
  const schoolName = isSuperAdmin
    ? schoolOptions.find((school) => school.id === schoolId)?.name ?? ''
    : user?.schoolName ?? 'Your school'
  const classesQuery = useSchoolClasses(schoolId, canRead && Boolean(schoolId))
  const [createOpen, setCreateOpen] = useState(false)

  if (!canRead) return <Navigate to="/403" replace />

  return (
    <div className="grid gap-6">
      <PageHeader
        title={isSuperAdmin ? 'School management' : 'Classes & sections'}
        description={
          isSuperAdmin
            ? 'View and manage classes for each school in the network.'
            : 'Manage the classes and sections at your school.'
        }
        actions={
          canWrite && schoolId ? (
            <Button onClick={() => setCreateOpen(true)}>
              <Plus /> Add class
            </Button>
          ) : undefined
        }
      />

      <Card>
        <CardHeader>
          <CardTitle>{isSuperAdmin ? 'Classes by school' : schoolName}</CardTitle>
        </CardHeader>
        <CardContent>
          {isSuperAdmin ? (
            schoolOptionsQuery.isError ? (
              <ErrorState error={schoolOptionsQuery.error} onRetry={() => schoolOptionsQuery.refetch()} />
            ) : schoolOptionsQuery.isPending ? (
              <Skeleton className="h-10 w-full sm:max-w-md" />
            ) : schoolOptions.length > 0 ? (
              <Select value={schoolId} onValueChange={setSelectedSchoolId}>
                <SelectTrigger className="w-full sm:max-w-md" aria-label="Select a school">
                  <SelectValue placeholder="Select a school" />
                </SelectTrigger>
                <SelectContent>
                  {schoolOptions.map((school) => (
                    <SelectItem key={school.id} value={school.id}>{school.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            ) : (
              <p className="text-sm text-muted-foreground">No schools are available yet.</p>
            )
          ) : (
            <p className="text-sm text-muted-foreground">{schoolName}</p>
          )}
        </CardContent>
      </Card>

      {schoolId ? (
        <Card>
          <CardContent className="p-0">
            {classesQuery.isError ? (
              <ErrorState error={classesQuery.error} onRetry={() => classesQuery.refetch()} />
            ) : classesQuery.isPending ? (
              <div className="grid gap-3 p-5">
                {Array.from({ length: 4 }, (_, index) => <Skeleton key={index} className="h-12 w-full" />)}
              </div>
            ) : classesQuery.data.length === 0 ? (
              <EmptyState
                icon={Building2}
                title="No classes added yet"
                description={`Add the first class for ${schoolName}.`}
                action={
                  canWrite && (
                    <Button onClick={() => setCreateOpen(true)}>
                      <Plus /> Add class
                    </Button>
                  )
                }
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b bg-muted/30 text-left text-muted-foreground">
                      <th scope="col" className="px-5 py-3 font-medium">Class</th>
                      <th scope="col" className="px-5 py-3 font-medium">Section</th>
                      <th scope="col" className="px-5 py-3 text-right font-medium">Students</th>
                    </tr>
                  </thead>
                  <tbody>
                    {classesQuery.data.map((schoolClass) => (
                      <tr key={schoolClass.id} className="border-b last:border-0">
                        <th scope="row" className="px-5 py-3 text-left font-medium">{schoolClass.name}</th>
                        <td className="px-5 py-3">{schoolClass.section}</td>
                        <td className="px-5 py-3 text-right tabular">
                          <span className="inline-flex items-center justify-end gap-2">
                            <Users className="size-4 text-muted-foreground" aria-hidden />
                            {formatNumber(schoolClass.studentCount)}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      ) : (
        !isSuperAdmin && (
          <EmptyState
            icon={Building2}
            title="No school is linked to this account"
            description="Ask your platform administrator to connect your account to a school."
          />
        )
      )}

      {schoolId && (
        <CreateClassDialog
          key={schoolId}
          schoolId={schoolId}
          schoolName={schoolName}
          open={createOpen}
          onOpenChange={setCreateOpen}
        />
      )}
    </div>
  )
}
