/** Shared tooltip body for Recharts: surface colors and text tokens only. */
export function ChartTooltipBox({
  title,
  label,
  value,
}: {
  title: string
  label: string
  value: string
}) {
  return (
    <div className="rounded-lg border bg-popover px-3 py-2 text-xs shadow-lg">
      <p className="font-medium text-foreground">{title}</p>
      <p className="mt-1 flex items-center gap-2 text-muted-foreground">
        <span className="size-2 rounded-full bg-chart-1" aria-hidden />
        {label}
        <span className="ml-auto pl-3 font-semibold text-foreground tabular">{value}</span>
      </p>
    </div>
  )
}
