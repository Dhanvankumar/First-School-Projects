import { useEffect, useRef, type RefObject } from 'react'

/** Pixels a wave travels per second. */
const SPEED = 190
/** Distance between two waves, in pixels. */
const SPACING = 300
/** Opacity of a wave as it leaves the origin. */
const STRENGTH = 0.08
/** How fast waves fade; at the far end of the page exp(-FADE) of STRENGTH is left. */
const FADE = 5
/** A mid blue that shows on both the light and the dark sections. */
const COLOR = '74, 144, 226'
/** [line width, share of the wave's opacity]; stacked so each wave has soft edges. */
const LAYERS = [
  [36, 0.06],
  [24, 0.08],
  [12, 0.12],
  [1.5, 0.6],
] as const
/** Fades the waves out towards every edge of the screen, so they never end abruptly. */
const EDGE_MASK =
  'linear-gradient(to right, transparent, #000 28%, #000 72%, transparent), linear-gradient(to bottom, transparent, #000 22%, #000 78%, transparent)'

/**
 * Circular waves that spread from `origin` over the whole page and weaken with distance.
 * One viewport-sized canvas draws only the rings on screen, so the page length costs nothing.
 */
export function PageWave({ origin }: { origin: RefObject<HTMLElement | null> }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const context = canvas?.getContext('2d')
    if (!canvas || !context) return

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
    let frame = 0

    const draw = (time: number) => {
      frame = requestAnimationFrame(draw)
      const width = canvas.clientWidth
      const height = canvas.clientHeight
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width
        canvas.height = height
      }
      context.clearRect(0, 0, width, height)

      const mark = origin.current
      const parent = mark?.offsetParent?.getBoundingClientRect()
      if (!mark || !parent) return

      // Layout offsets ignore the mark's own sway, which would otherwise shake every wave.
      const startRadius = mark.offsetWidth / 2
      const x = parent.left + mark.offsetLeft + startRadius
      const y = parent.top + mark.offsetTop + startRadius

      const centerOnPage = y + window.scrollY
      const reach = Math.max(centerOnPage, document.documentElement.scrollHeight - centerOnPage, width)

      const nearest = Math.hypot(Math.max(-x, 0, x - width), Math.max(-y, 0, y - height))
      const farthest = Math.hypot(Math.max(x, width - x), Math.max(y, height - y))
      const phase = ((time / 1000) * SPEED) % SPACING
      const first = Math.max(0, Math.floor((nearest - startRadius - phase) / SPACING))

      for (let radius = startRadius + phase + first * SPACING; radius <= farthest + 20; radius += SPACING) {
        const travelled = radius - startRadius
        const fadeIn = Math.min(1, travelled / 60)
        const alpha = STRENGTH * fadeIn * Math.exp((-FADE * travelled) / reach)
        context.beginPath()
        context.arc(x, y, radius, 0, Math.PI * 2)
        for (const [lineWidth, share] of LAYERS) {
          context.strokeStyle = `rgba(${COLOR}, ${alpha * share})`
          context.lineWidth = lineWidth
          context.stroke()
        }
      }
    }

    const start = () => {
      cancelAnimationFrame(frame)
      context.clearRect(0, 0, canvas.width, canvas.height)
      if (!reducedMotion.matches) frame = requestAnimationFrame(draw)
    }
    start()
    reducedMotion.addEventListener('change', start)

    return () => {
      cancelAnimationFrame(frame)
      reducedMotion.removeEventListener('change', start)
    }
  }, [origin])

  // Above the sections (their backgrounds are opaque), below the sticky header and chat.
  return (
    <canvas
      ref={canvasRef}
      aria-hidden
      className="pointer-events-none fixed inset-0 z-40 size-full"
      style={{ maskImage: EDGE_MASK, maskComposite: 'intersect' }}
    />
  )
}
