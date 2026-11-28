import { format, parseISO } from 'date-fns'
import { CalendarDays } from 'lucide-react'
import { useState } from 'react'
import { DayPicker, type DateRange as PickerRange } from 'react-day-picker'
import 'react-day-picker/style.css'
import { Button } from '@/components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import type { DateRange } from '@/types/api'
import { RANGE_PRESETS, type RangePreset } from '@/utils/dateRange'

interface Props {
  preset: RangePreset
  range: DateRange
  onPresetChange: (preset: RangePreset) => void
  onCustomRange: (range: DateRange) => void
}

/** Preset select (Today … Last 90 days) plus a calendar for a custom range. */
export function DateRangeFilter({ preset, range, onPresetChange, onCustomRange }: Props) {
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState<PickerRange | undefined>()

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Select
        value={preset}
        onValueChange={(v) => {
          const next = v as RangePreset
          if (next === 'custom') setOpen(true)
          onPresetChange(next)
        }}
      >
        <SelectTrigger className="w-40" aria-label="Date range">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {RANGE_PRESETS.map((p) => (
            <SelectItem key={p.value} value={p.value}>
              {p.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      {preset === 'custom' && (
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger asChild>
            <Button variant="outline" className="font-normal">
              <CalendarDays />
              {format(parseISO(range.from), 'd MMM')} – {format(parseISO(range.to), 'd MMM yyyy')}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto">
            <DayPicker
              mode="range"
              numberOfMonths={2}
              disabled={{ after: new Date() }}
              selected={draft ?? { from: parseISO(range.from), to: parseISO(range.to) }}
              onSelect={setDraft}
              className="text-sm [--rdp-accent-color:var(--primary)] [--rdp-accent-background-color:var(--secondary)]"
            />
            <div className="flex justify-end gap-2 border-t pt-3">
              <Button variant="ghost" size="sm" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button
                size="sm"
                disabled={!draft?.from || !draft.to}
                onClick={() => {
                  if (draft?.from && draft.to) {
                    onCustomRange({ from: format(draft.from, 'yyyy-MM-dd'), to: format(draft.to, 'yyyy-MM-dd') })
                    setOpen(false)
                  }
                }}
              >
                Apply
              </Button>
            </div>
          </PopoverContent>
        </Popover>
      )}
    </div>
  )
}
