import type { PaginationState } from '@tanstack/react-table'
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { formatNumber } from '@/utils/format'

const PAGE_SIZES = [10, 20, 50, 100]

export function DataTablePagination({
  pagination,
  rowCount,
  onPaginationChange,
}: {
  pagination: PaginationState
  rowCount: number
  onPaginationChange: (p: PaginationState) => void
}) {
  const { pageIndex, pageSize } = pagination
  const pageCount = Math.max(1, Math.ceil(rowCount / pageSize))
  const first = rowCount === 0 ? 0 : pageIndex * pageSize + 1
  const last = Math.min(rowCount, (pageIndex + 1) * pageSize)
  const go = (index: number) => onPaginationChange({ pageIndex: index, pageSize })

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
      <p className="text-muted-foreground" aria-live="polite">
        {formatNumber(first)}–{formatNumber(last)} of {formatNumber(rowCount)}
      </p>
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2">
          <span className="text-muted-foreground">Rows</span>
          <Select
            value={String(pageSize)}
            onValueChange={(v) => onPaginationChange({ pageIndex: 0, pageSize: Number(v) })}
          >
            <SelectTrigger className="h-8 w-20" aria-label="Rows per page">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {PAGE_SIZES.map((s) => (
                <SelectItem key={s} value={String(s)}>
                  {s}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <span className="text-muted-foreground tabular">
          Page {pageIndex + 1} of {pageCount}
        </span>
        <div className="flex gap-1">
          <Button variant="outline" size="icon-sm" aria-label="First page" disabled={pageIndex === 0} onClick={() => go(0)}>
            <ChevronsLeft />
          </Button>
          <Button variant="outline" size="icon-sm" aria-label="Previous page" disabled={pageIndex === 0} onClick={() => go(pageIndex - 1)}>
            <ChevronLeft />
          </Button>
          <Button variant="outline" size="icon-sm" aria-label="Next page" disabled={pageIndex >= pageCount - 1} onClick={() => go(pageIndex + 1)}>
            <ChevronRight />
          </Button>
          <Button variant="outline" size="icon-sm" aria-label="Last page" disabled={pageIndex >= pageCount - 1} onClick={() => go(pageCount - 1)}>
            <ChevronsRight />
          </Button>
        </div>
      </div>
    </div>
  )
}
