"use client"

import { usePathname } from "next/navigation"

import { isPushedScreen } from "@/lib/nav"
import { cn } from "@/lib/utils"

/**
 * Action row for forms. Inline on desktop; on mobile it pins above the bottom
 * navigation so Save is always reachable. Forms add `max-md:pb-20` so the last
 * field is never hidden behind it.
 */
export function StickyActions({
  className,
  ...props
}: React.ComponentProps<"div">) {
  const pathname = usePathname()
  // Tab pages keep it above the floating tab bar; pushed screens have no tab bar.
  const above = isPushedScreen(pathname)
    ? "max-md:bottom-0 max-md:pb-[max(0.75rem,env(safe-area-inset-bottom))]"
    : "max-md:bottom-(--bottom-nav-height)"
  return (
    <div
      data-slot="sticky-actions"
      className={cn(
        "max-md:fixed max-md:inset-x-0 max-md:z-30 max-md:flex-row max-md:justify-end max-md:gap-2 max-md:border-t max-md:bg-background/95 max-md:px-4 max-md:py-3 max-md:backdrop-blur print:hidden",
        above,
        className
      )}
      {...props}
    />
  )
}
