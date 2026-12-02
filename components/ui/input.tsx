import * as React from "react"
import { cn } from "@/lib/utils"
import { labelClass } from "./label-style"

// Source: ui.shadcn.com input (new-york-v4). Box, radius, shadow, ring and file styles removed:
// the input is a hairline rule under the text. Focus thickens the rule to 2px ink and shows the 2px ink outline.
function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        "h-12 w-full min-w-0 rounded-none border-0 border-b border-rule bg-transparent px-0 text-body text-foreground caret-ink shadow-none placeholder:text-ink-2 selection:bg-accent selection:text-ink",
        "focus-visible:border-b-2 focus-visible:border-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
        "aria-invalid:border-b-2 aria-invalid:border-ink",
        "disabled:pointer-events-none disabled:border-rule disabled:text-ink-2",
        className
      )}
      {...props}
    />
  )
}

function InputLabel({ className, ...props }: React.ComponentProps<"label">) {
  return <label data-slot="input-label" className={cn(labelClass, "block text-ink-2", className)} {...props} />
}

/** Error or hint line under the rule. Meta size, never a red border. */
function InputMessage({ className, ...props }: React.ComponentProps<"p">) {
  return <p data-slot="input-message" className={cn("pt-2 text-meta text-ink-2", className)} {...props} />
}

export { Input, InputLabel, InputMessage }
