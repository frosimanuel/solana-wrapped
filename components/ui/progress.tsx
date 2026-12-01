import * as React from "react"
import { cn } from "@/lib/utils"

type ProgressProps = Omit<React.ComponentProps<"div">, "children"> & {
  /** 0 to 100. Omit for an indeterminate bar (never a fake percentage). */
  readonly value?: number
}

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
      className={cn("relative h-2 w-full overflow-hidden rounded-full bg-surface-2", className)}
      {...props}
    >
      <div
        data-slot="progress-indicator"
        className={cn("h-full rounded-full bg-text", isDeterminate ? "transition-[width]" : "w-1/3 animate-pulse")}
        style={isDeterminate ? { width: `${clamped}%` } : undefined}
      />
    </div>
  )
}

export { Progress }
