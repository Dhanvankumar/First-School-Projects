import {
  columnVisibilityFeature,
  rowPaginationFeature,
  rowSelectionFeature,
  rowSortingFeature,
  tableFeatures,
  useTable,
  type ColumnDef,
  type PaginationState,
  type RowData,
  type RowSelectionState,
  type SortingState,
  type ColumnVisibilityState,
} from '@tanstack/react-table'
import { ArrowDown, ArrowUp, ChevronsUpDown, Columns3 } from 'lucide-react'
import type { ReactNode } from 'react'
import { EmptyState, ErrorState } from '@/components/common/States'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { cn } from '@/utils/cn'
import { DataTablePagination } from './DataTablePagination'

/** Feature set shared by every server-driven table in the app. */
export const serverTableFeatures = tableFeatures({
  rowSortingFeature,
  rowPaginationFeature,
  rowSelectionFeature,
  columnVisibilityFeature,
})

export type ServerColumnDef<TData extends RowData> = ColumnDef<typeof serverTableFeatures, TData, any> // eslint-disable-line @typescript-eslint/no-explicit-any

export interface ServerTableState {
  pagination: PaginationState
  sorting: SortingState
  rowSelection: RowSelectionState
  columnVisibility: ColumnVisibilityState
}

interface DataTableProps<TData extends RowData> {
  columns: ServerColumnDef<TData>[]
  data: TData[]
  rowCount: number
  getRowId: (row: TData) => string
  state: ServerTableState
  onPaginationChange: (updater: PaginationState | ((old: PaginationState) => PaginationState)) => void
  onSortingChange: (updater: SortingState | ((old: SortingState) => SortingState)) => void
  onRowSelectionChange: (updater: RowSelectionState | ((old: RowSelectionState) => RowSelectionState)) => void
  onColumnVisibilityChange: (updater: ColumnVisibilityState | ((old: ColumnVisibilityState) => ColumnVisibilityState)) => void
  isLoading: boolean
  isFetching?: boolean
  error?: unknown
  onRetry?: () => void
  toolbar?: ReactNode
  emptyState?: ReactNode
  /** Rendered above the table while rows are selected (bulk actions). */
  selectionActions?: (selectedIds: string[]) => ReactNode
  caption: string
}

/**
 * Headless TanStack Table v9 wired for server-side pagination and sorting.
 * The server returns one processed page; the table never sorts or slices locally.
 */
export function DataTable<TData extends RowData>({
  columns,
  data,
  rowCount,
  getRowId,
  state,
  onPaginationChange,
  onSortingChange,
  onRowSelectionChange,
  onColumnVisibilityChange,
  isLoading,
  isFetching,
  error,
  onRetry,
  toolbar,
  emptyState,
  selectionActions,
  caption,
}: DataTableProps<TData>) {
  const table = useTable({
    features: serverTableFeatures,
    columns,
    data,
    rowCount,
    getRowId: (row) => getRowId(row),
    state,
    onPaginationChange,
    onSortingChange,
    onRowSelectionChange,
    onColumnVisibilityChange,
    manualPagination: true,
    manualSorting: true,
    enableSortingRemoval: true,
  })

  const selectedIds = Object.keys(state.rowSelection).filter((id) => state.rowSelection[id])
  const visibleColumnCount = table.getVisibleLeafColumns().length

  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap items-center gap-2">
        {toolbar}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" className="ml-auto">
              <Columns3 /> Columns
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuLabel>Show columns</DropdownMenuLabel>
            <DropdownMenuSeparator />
            {table
              .getAllLeafColumns()
              .filter((c) => c.getCanHide())
              .map((column) => (
                <DropdownMenuCheckboxItem
                  key={column.id}
                  checked={column.getIsVisible()}
                  onCheckedChange={(v) => column.toggleVisibility(Boolean(v))}
                  onSelect={(e) => e.preventDefault()}
                >
                  {typeof column.columnDef.header === 'string' ? column.columnDef.header : column.id}
                </DropdownMenuCheckboxItem>
              ))}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {selectionActions && selectedIds.length > 0 && (
        <div className="flex flex-wrap items-center gap-3 rounded-lg border border-gold/40 bg-gold-soft/60 px-4 py-2 text-sm">
          <span className="font-medium">{selectedIds.length} selected</span>
          {selectionActions(selectedIds)}
          <Button variant="ghost" size="sm" className="ml-auto" onClick={() => onRowSelectionChange({})}>
            Clear selection
          </Button>
        </div>
      )}

      <div className={cn('overflow-hidden rounded-xl border bg-card shadow-card', isFetching && !isLoading && 'opacity-80')}>
        <Table aria-busy={isLoading || isFetching}>
          <caption className="sr-only">{caption}</caption>
          <TableHeader>
            {table.getHeaderGroups().map((group) => (
              <TableRow key={group.id} className="hover:bg-transparent">
                {group.headers.map((header) => {
                  const sorted = header.column.getIsSorted()
                  const canSort = header.column.getCanSort()
                  return (
                    <TableHead
                      key={header.id}
                     
                      aria-sort={sorted === 'asc' ? 'ascending' : sorted === 'desc' ? 'descending' : canSort ? 'none' : undefined}
                    >
                      {header.isPlaceholder ? null : canSort ? (
                        <button
                          type="button"
                          onClick={header.column.getToggleSortingHandler()}
                          className="-ml-1 inline-flex cursor-pointer items-center gap-1 rounded px-1 uppercase hover:text-foreground"
                        >
                          <table.FlexRender header={header} />
                          {sorted === 'asc' ? (
                            <ArrowUp className="size-3.5" />
                          ) : sorted === 'desc' ? (
                            <ArrowDown className="size-3.5" />
                          ) : (
                            <ChevronsUpDown className="size-3.5 opacity-50" />
                          )}
                        </button>
                      ) : (
                        <table.FlexRender header={header} />
                      )}
                    </TableHead>
                  )
                })}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {isLoading ? (
              Array.from({ length: Math.min(state.pagination.pageSize, 8) }, (_, i) => (
                <TableRow key={i}>
                  {Array.from({ length: visibleColumnCount }, (_, j) => (
                    <TableCell key={j}>
                      <Skeleton className="h-4 w-full max-w-40" />
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : error ? (
              <TableRow className="hover:bg-transparent">
                <TableCell colSpan={visibleColumnCount}>
                  <ErrorState error={error} onRetry={onRetry} />
                </TableCell>
              </TableRow>
            ) : table.getRowModel().rows.length === 0 ? (
              <TableRow className="hover:bg-transparent">
                <TableCell colSpan={visibleColumnCount}>{emptyState ?? <EmptyState title="No results" />}</TableCell>
              </TableRow>
            ) : (
              table.getRowModel().rows.map((row) => (
                <TableRow key={row.id} data-state={row.getIsSelected() ? 'selected' : undefined}>
                  {row.getVisibleCells().map((cell) => (
                    <TableCell key={cell.id}>
                      <table.FlexRender cell={cell} />
                    </TableCell>
                  ))}
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <DataTablePagination
        pagination={state.pagination}
        rowCount={rowCount}
        onPaginationChange={onPaginationChange}
      />
    </div>
  )
}
