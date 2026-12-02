import * as React from "react"
import { cn } from "@/lib/utils"

// The box keeps the size the caller gives it; inside it a hairline rule draws in once. No shimmer, no pulse.
function Skeleton({ className, ...props }: React.ComponentProps<"div">): React.JSX.Element {
  return (
    <div data-slot="skeleton" aria-hidden="true" className={cn("flex items-end rounded-none", className)} {...props}>
      <div className="m-draw-rule h-px w-full bg-ink-2" />
    </div>
  )
}

export { Skeleton }
