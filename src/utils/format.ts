import { formatDistanceToNowStrict, format as formatDate, parseISO } from 'date-fns'

const integer = new Intl.NumberFormat('en-IN')
const compact = new Intl.NumberFormat('en-IN', { notation: 'compact', maximumFractionDigits: 1 })
const currency = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 })

export const formatNumber = (value: number) => integer.format(value)
export const formatCompact = (value: number) => compact.format(value)
export const formatCurrency = (value: number) => currency.format(value)
export const formatPercent = (value: number, digits = 1) => `${value.toFixed(digits)}%`

export const formatDay = (iso: string) => formatDate(parseISO(iso), 'd MMM yyyy')
export const formatShortDay = (iso: string) => formatDate(parseISO(iso), 'd MMM')
export const formatRelative = (iso: string) => `${formatDistanceToNowStrict(parseISO(iso))} ago`

/** Percentage change between two values; null when there is no baseline. */
export function percentChange(current: number, previous: number | null): number | null {
  if (previous === null || previous === 0) return null
  return ((current - previous) / Math.abs(previous)) * 100
}

export function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('')
}
