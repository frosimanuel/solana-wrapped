import * as React from "react"
import { cn } from "@/lib/utils"

type ProgressProps = Omit<React.ComponentProps<"div">, "children"> & {
  /** 0 to 100. Omit for an indeterminate line (never a fake percentage). */
  readonly value?: number
}

// A 2px ink line over a hairline rule. Indeterminate is a static third of the line: nothing loops. The fill scales
// (transform) instead of animating its width, so a new value never re-lays out the page (jitter lane).
function Progress({ className, value, ...props }: ProgressProps): React.JSX.Element {
  const isDeterminate = typeof value === "number"
  const clamped = isDeterminate ? Math.min(100, Math.max(0, value)) : undefined
  return (
    <div
      data-slot="progress"
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={clamped}
      className={cn("relative h-0.5 w-full overflow-hidden rounded-none bg-rule", className)}
      {...props}
    >
      <div
        data-slot="progress-indicator"
        className={cn("h-full rounded-none bg-ink", isDeterminate ? "w-full origin-left transition-transform" : "m-draw w-1/3")}
        style={isDeterminate ? { transform: `scaleX(${(clamped ?? 0) / 100})` } : undefined}
      />
    </div>
  )
}

export { Progress }
