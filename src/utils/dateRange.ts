import { format, startOfDay, subDays } from 'date-fns'
import type { DateRange } from '@/types/api'

export const RANGE_PRESETS = [
  { value: 'today', label: 'Today' },
  { value: '7d', label: 'Last 7 days' },
  { value: '30d', label: 'Last 30 days' },
  { value: '90d', label: 'Last 90 days' },
  { value: 'custom', label: 'Custom range' },
] as const

export type RangePreset = (typeof RANGE_PRESETS)[number]['value']

const iso = (d: Date) => format(d, 'yyyy-MM-dd')

export function isRangePreset(value: string | null): value is RangePreset {
  return RANGE_PRESETS.some((p) => p.value === value)
}

/** Converts a preset (or explicit custom bounds) into the inclusive range sent to the API. */
export function resolveRange(preset: RangePreset, from?: string | null, to?: string | null): DateRange {
  const today = startOfDay(new Date())
  switch (preset) {
    case 'today':
      return { from: iso(today), to: iso(today) }
    case '7d':
      return { from: iso(subDays(today, 6)), to: iso(today) }
    case '90d':
      return { from: iso(subDays(today, 89)), to: iso(today) }
    case 'custom':
      if (from && to) return { from, to }
      return { from: iso(subDays(today, 29)), to: iso(today) }
    case '30d':
    default:
      return { from: iso(subDays(today, 29)), to: iso(today) }
  }
}
