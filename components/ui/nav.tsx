"use client"

import * as React from "react"
import { NavigationMenu as NavPrimitive } from "radix-ui"
import { cn } from "@/lib/utils"
import { labelClass } from "./label-style"

// Source: ui.shadcn.com navigation-menu (new-york-v4), reduced to Root, List, Item and Link.
// The trigger, content, viewport and indicator are dropped: the nav is one line of words with a hairline under it.
function Nav({ className, children, ...props }: React.ComponentProps<typeof NavPrimitive.Root>) {
  return (
    <NavPrimitive.Root
      data-slot="nav"
      className={cn("w-full border-b border-rule pb-3", className)}
      {...props}
    >
      {children}
    </NavPrimitive.Root>
  )
}

function NavList({ className, ...props }: React.ComponentProps<typeof NavPrimitive.List>) {
  return <NavPrimitive.List data-slot="nav-list" className={cn("flex flex-wrap items-baseline gap-x-6 gap-y-2", className)} {...props} />
}

function NavItem({ className, ...props }: React.ComponentProps<typeof NavPrimitive.Item>) {
  return <NavPrimitive.Item data-slot="nav-item" className={cn("list-none", className)} {...props} />
}

function NavLink({ className, ...props }: React.ComponentProps<typeof NavPrimitive.Link>) {
  return (
    <NavPrimitive.Link
      data-slot="nav-link"
      className={cn(
        labelClass,
        "rounded-none text-foreground underline-offset-4 outline-none hover:underline focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ring data-[active]:underline",
        className
      )}
      {...props}
    />
  )
}

export { Nav, NavList, NavItem, NavLink }
