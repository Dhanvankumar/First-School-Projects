import type { PaginationState, RowSelectionState, SortingState, ColumnVisibilityState } from '@tanstack/react-table'
import { Building2, CirclePause, CirclePlay, MoreHorizontal, Plus, Search } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { PageHeader } from '@/components/common/PageHeader'
import { EmptyState } from '@/components/common/States'
import { DataTable, type ServerColumnDef } from '@/components/tables/DataTable'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Can } from '@/features/auth/components/guards'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import { usePermission } from '@/hooks/usePermission'
import { formatDay, formatNumber } from '@/utils/format'
import { CreateSchoolDialog } from '../components/CreateSchoolDialog'
import { SchoolStatusBadge } from '../components/SchoolStatusBadge'
import { StatusChangeDialog, type StatusChangeTarget } from '../components/StatusChangeDialog'
import { useSchoolsList } from '../hooks/useSchools'
import type { School, SchoolStatus } from '../types'

const STATUS_ALL = 'ALL'

export function SchoolsPage() {
  const canChangeStatus = usePermission('school:status:update')
  const [search, setSearch] = useState('')
  const q = useDebouncedValue(search.trim())
  const [status, setStatus] = useState<SchoolStatus | typeof STATUS_ALL>(STATUS_ALL)
  const [pagination, setPagination] = useState<PaginationState>({ pageIndex: 0, pageSize: 20 })
  const [sorting, setSorting] = useState<SortingState>([{ id: 'createdAt', desc: true }])
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({})
  const [columnVisibility, setColumnVisibility] = useState<ColumnVisibilityState>({ district: false })
  const [createOpen, setCreateOpen] = useState(false)
  const [statusTarget, setStatusTarget] = useState<StatusChangeTarget | null>(null)

  const sort = sorting[0] ? `${sorting[0].id},${sorting[0].desc ? 'desc' : 'asc'}` : undefined
  const query = useSchoolsList({
    page: pagination.pageIndex,
    size: pagination.pageSize,
    sort,
    q: q || undefined,
    status: status === STATUS_ALL ? undefined : status,
  })

  // Filters change the result set: go back to page 1 and drop stale selections.
  const resetPaging = () => {
    setPagination((p) => ({ ...p, pageIndex: 0 }))
    setRowSelection({})
  }

  const columns: ServerColumnDef<School>[] = [
    ...(canChangeStatus
      ? [
          {
            id: 'select',
            enableSorting: false,
            enableHiding: false,
            header: ({ table }) => (
              <Checkbox
                aria-label="Select all schools on this page"
                checked={table.getIsAllPageRowsSelected() ? true : table.getIsSomePageRowsSelected() ? 'indeterminate' : false}
                onCheckedChange={(v) => table.toggleAllPageRowsSelected(Boolean(v))}
              />
            ),
            cell: ({ row }) => (
              <Checkbox
                aria-label={`Select ${row.original.name}`}
                checked={row.getIsSelected()}
                onCheckedChange={(v) => row.toggleSelected(Boolean(v))}
              />
            ),
          } satisfies ServerColumnDef<School>,
        ]
      : []),
    {
      accessorKey: 'name',
      header: 'School',
      enableHiding: false,
      cell: ({ row }) => (
        <div className="min-w-48">
          <p className="font-medium"><Link to={`/super-admin/schools/${row.original.id}`} className="hover:text-primary hover:underline">{row.original.name}</Link></p>
          <p className="text-xs text-muted-foreground">
            {row.original.code} · {row.original.board}
          </p>
        </div>
      ),
    },
    { accessorKey: 'city', header: 'City' },
    { accessorKey: 'district', header: 'District' },
    {
      accessorKey: 'adminName',
      header: 'Admin',
      enableSorting: false,
      cell: ({ row }) =>
        row.original.adminName ? (
          <div>
            <p>{row.original.adminName}</p>
            <p className="text-xs text-muted-foreground">{row.original.adminEmail}</p>
          </div>
        ) : (
          <span className="text-muted-foreground">Not assigned</span>
        ),
    },
    {
      accessorKey: 'studentCount',
      header: 'Students',
      cell: ({ getValue }) => <span className="tabular">{formatNumber(getValue<number>())}</span>,
    },
    {
      accessorKey: 'teacherCount',
      header: 'Teachers',
      cell: ({ getValue }) => <span className="tabular">{formatNumber(getValue<number>())}</span>,
    },
    {
      accessorKey: 'status',
      header: 'Status',
      cell: ({ row }) => <SchoolStatusBadge status={row.original.status} />,
    },
    {
      accessorKey: 'createdAt',
      header: 'Registered',
      cell: ({ getValue }) => <span className="whitespace-nowrap">{formatDay(getValue<string>())}</span>,
    },
    ...(canChangeStatus
      ? [
          {
            id: 'actions',
            enableSorting: false,
            enableHiding: false,
            header: () => <span className="sr-only">Actions</span>,
            cell: ({ row }) => {
              const school = row.original
              return (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon-sm" aria-label={`Actions for ${school.name}`}>
                      <MoreHorizontal />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuLabel>{school.code}</DropdownMenuLabel>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem asChild>
                      <Link to={`/super-admin/schools/${school.id}`}><Building2 /> Manage school</Link>
                    </DropdownMenuItem>
                    {school.status !== 'ACTIVE' && (
                      <DropdownMenuItem onSelect={() => setStatusTarget({ ids: [school.id], status: 'ACTIVE', name: school.name })}>
                        <CirclePlay /> Activate
                      </DropdownMenuItem>
                    )}
                    {school.status !== 'SUSPENDED' && (
                      <DropdownMenuItem
                        destructive
                        onSelect={() => setStatusTarget({ ids: [school.id], status: 'SUSPENDED', name: school.name })}
                      >
                        <CirclePause /> Suspend
                      </DropdownMenuItem>
                    )}
                  </DropdownMenuContent>
                </DropdownMenu>
              )
            },
          } satisfies ServerColumnDef<School>,
        ]
      : []),
  ]

  const hasFilters = Boolean(q) || status !== STATUS_ALL

  return (
    <div className="grid gap-6">
      <PageHeader
        title="Schools"
        description="Register, activate and suspend mini schools in the network."
        actions={
          <Can permission="school:create">
            <Button onClick={() => setCreateOpen(true)}>
              <Plus /> Register school
            </Button>
          </Can>
        }
      />

      <DataTable
        caption="Schools in the network"
        columns={columns}
        data={query.data?.content ?? EMPTY_ROWS}
        rowCount={query.data?.totalElements ?? 0}
        getRowId={(s) => s.id}
        state={{ pagination, sorting, rowSelection, columnVisibility }}
        onPaginationChange={(u) => {
          setPagination(u)
          setRowSelection({})
        }}
        onSortingChange={(u) => {
          setSorting(u)
          resetPaging()
        }}
        onRowSelectionChange={setRowSelection}
        onColumnVisibilityChange={setColumnVisibility}
        isLoading={query.isPending}
        isFetching={query.isFetching}
        error={query.isError ? query.error : undefined}
        onRetry={() => query.refetch()}
        toolbar={
          <>
            <div className="relative w-full sm:w-72">
              <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
              <Input
                type="search"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value)
                  resetPaging()
                }}
                placeholder="Search name, code or city"
                aria-label="Search schools"
                className="pl-9"
              />
            </div>
            <Select
              value={status}
              onValueChange={(v) => {
                setStatus(v as SchoolStatus | typeof STATUS_ALL)
                resetPaging()
              }}
            >
              <SelectTrigger className="w-40" aria-label="Filter by status">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={STATUS_ALL}>All statuses</SelectItem>
                <SelectItem value="ACTIVE">Active</SelectItem>
                <SelectItem value="PENDING">Pending</SelectItem>
                <SelectItem value="SUSPENDED">Suspended</SelectItem>
              </SelectContent>
            </Select>
          </>
        }
        selectionActions={(ids) => (
          <>
            <Button size="sm" variant="outline" onClick={() => setStatusTarget({ ids, status: 'ACTIVE' })}>
              <CirclePlay /> Activate
            </Button>
            <Button size="sm" variant="destructive" onClick={() => setStatusTarget({ ids, status: 'SUSPENDED' })}>
              <CirclePause /> Suspend
            </Button>
          </>
        )}
        emptyState={
          <EmptyState
            icon={Building2}
            title={hasFilters ? 'No schools match these filters' : 'No schools registered yet'}
            description={hasFilters ? 'Try a different search or status.' : 'Register the first mini school to get started.'}
          />
        }
      />

      <CreateSchoolDialog open={createOpen} onOpenChange={setCreateOpen} />
      <StatusChangeDialog
        target={statusTarget}
        onClose={(done) => {
          if (done) setRowSelection({})
          setStatusTarget(null)
        }}
      />
    </div>
  )
}

const EMPTY_ROWS: School[] = []
