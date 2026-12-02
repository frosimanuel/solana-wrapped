import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"
import { Slot } from "radix-ui"
import { labelClass } from "./label-style"

// A badge is a plain label: no fill, no border, no pill. Variants only change ink versus grey.
const badgeVariants = cva(`${labelClass} inline-flex w-fit shrink-0 items-center whitespace-nowrap rounded-none border-0 bg-transparent p-0 shadow-none`, {
  variants: {
    variant: {
      default: "text-foreground",
      secondary: "text-ink-2",
      destructive: "text-foreground",
      outline: "text-foreground",
      ghost: "text-ink-2",
      link: "text-foreground underline decoration-1 underline-offset-4 [a&]:hover:decoration-2",
    },
  },
  defaultVariants: {
    variant: "default",
  },
})

function Badge({
  className,
  variant = "default",
  asChild = false,
  ...props
}: React.ComponentProps<"span"> &
  VariantProps<typeof badgeVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot.Root : "span"

  return (
    <Comp
      data-slot="badge"
      data-variant={variant}
      className={cn(badgeVariants({ variant }), className)}
      {...props}
    />
  )
}

export { Badge, badgeVariants }
