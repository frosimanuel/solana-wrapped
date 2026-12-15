import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"
import { Slot } from "radix-ui"
import { labelClass } from "./label-style"

// Primary: an ink block with paper label text. Every other variant is a bare word with a 1px ink underline.
// Hover underlines (blocks) or thickens the underline (words); nothing darkens, nothing glows.
const buttonVariants = cva(
  `${labelClass} inline-flex shrink-0 items-center justify-center whitespace-nowrap rounded-none border-0 shadow-none transition-opacity outline-none focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ring disabled:pointer-events-none`,
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground hover:underline hover:underline-offset-4 disabled:bg-ink-2",
        destructive: "bg-primary text-primary-foreground hover:underline hover:underline-offset-4 disabled:bg-ink-2",
        outline: "bg-transparent text-foreground underline decoration-1 underline-offset-4 hover:decoration-2 disabled:text-ink-2",
        secondary: "bg-transparent text-foreground underline decoration-1 underline-offset-4 hover:decoration-2 disabled:text-ink-2",
        ghost: "bg-transparent text-foreground hover:underline hover:underline-offset-4 disabled:text-ink-2",
        link: "bg-transparent text-foreground underline decoration-1 underline-offset-4 hover:decoration-2 disabled:text-ink-2",
      },
      size: {
        default: "h-12 px-6",
        xs: "h-6 px-2",
        sm: "h-10 px-4",
        lg: "h-12 px-6",
        icon: "size-12",
        "icon-xs": "size-6",
        "icon-sm": "size-10",
        "icon-lg": "size-12",
      },
    },
    compoundVariants: [
      { variant: ["outline", "secondary", "ghost", "link"], size: ["default", "sm", "lg", "xs"], class: "h-auto px-0 py-1" },
    ],
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

function Button({
  className,
  variant = "default",
  size = "default",
  asChild = false,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean
  }) {
  const Comp = asChild ? Slot.Root : "button"

  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
