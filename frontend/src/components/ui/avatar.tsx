import * as AvatarPrimitive from '@radix-ui/react-avatar'
import { cn } from '@/utils/cn'
import { initials } from '@/utils/format'

export function Avatar({
  name,
  src,
  className,
}: {
  name: string
  src?: string | null
  className?: string
}) {
  return (
    <AvatarPrimitive.Root
      className={cn('relative flex size-8 shrink-0 overflow-hidden rounded-full', className)}
    >
      {src && <AvatarPrimitive.Image src={src} alt="" className="size-full object-cover" />}
      <AvatarPrimitive.Fallback className="flex size-full items-center justify-center border border-gold/20 bg-gold text-xs font-bold tracking-wide text-gold-foreground ring-1 ring-inset ring-white/20">
        {initials(name)}
      </AvatarPrimitive.Fallback>
    </AvatarPrimitive.Root>
  )
}
