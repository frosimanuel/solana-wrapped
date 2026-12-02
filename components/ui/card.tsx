import * as React from "react"
import { cn } from "@/lib/utils"
import { labelClass } from "./label-style"

// There is no card (docs/design/style.md). The exports stay so other lanes compile; each renders a
// section that opens with a label and a hairline rule. No fill, no box, no shadow, no radius.
function Card({ className, ...props }: React.ComponentProps<"section">) {
  return <section data-slot="card" className={cn("flex flex-col gap-4 text-foreground", className)} {...props} />
}

function CardHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card-header"
      className={cn("grid auto-rows-min items-baseline gap-x-4 border-b border-rule pb-3 has-data-[slot=card-action]:grid-cols-[1fr_auto]", className)}
      {...props}
    />
  )
}

function CardTitle({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="card-title" className={cn(labelClass, className)} {...props} />
}

function CardDescription({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="card-description" className={cn("pt-2 text-meta text-ink-2", className)} {...props} />
}

function CardAction({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="card-action" className={cn("col-start-2 row-start-1 self-baseline justify-self-end", className)} {...props} />
}

function CardContent({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="card-content" className={cn(className)} {...props} />
}

function CardFooter({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="card-footer" className={cn("flex items-center text-meta text-ink-2", className)} {...props} />
}

export { Card, CardHeader, CardFooter, CardTitle, CardAction, CardDescription, CardContent }
