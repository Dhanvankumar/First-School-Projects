import { BrandMark } from './BrandMark'

export function FullPageLoader({ label = 'Loading' }: { label?: string }) {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-4" role="status" aria-live="polite">
      <BrandMark className="size-12 animate-pulse" />
      <p className="text-sm text-muted-foreground">{label}…</p>
    </div>
  )
}

export function RouteFallback() {
  return (
    <div className="flex min-h-[50vh] items-center justify-center" role="status" aria-live="polite">
      <div className="size-6 animate-spin rounded-full border-2 border-muted border-t-primary" />
      <span className="sr-only">Loading page</span>
    </div>
  )
}
