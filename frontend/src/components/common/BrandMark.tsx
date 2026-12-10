import { cn } from '@/utils/cn'

/** Platform logo: a ghat (steps to the river) above Ganga waves. */
export function BrandMark({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        'relative size-8 shrink-0 overflow-hidden rounded-xl border border-lime/35 bg-white shadow-[0_8px_24px_rgba(0,0,0,0.18)]',
        className,
      )}
    >
      <img
        src="/arun-sir-logo.png"
        alt=""
        aria-hidden
        className="h-full w-full origin-[58%_28%] scale-125 object-cover object-[58%_28%]"
      />
    </span>
  )
}

export function BrandName({ className, compact = false }: { className?: string; compact?: boolean }) {
  return (
    <div className={cn('min-w-0 leading-tight', className)}>
      <p className="truncate font-display text-sm font-bold tracking-wide">ARUN SIR</p>
      {!compact && (
        <p className="truncate text-[11px] font-semibold tracking-[0.18em] text-gold">GANGA GHAAT</p>
      )}
    </div>
  )
}
