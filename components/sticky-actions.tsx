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
  return (
    <div
      data-slot="sticky-actions"
      className={cn(
        "max-md:fixed max-md:inset-x-0 max-md:bottom-(--bottom-nav-height) max-md:z-30 max-md:gap-2 max-md:border-t max-md:bg-background/95 max-md:px-4 max-md:py-3 max-md:backdrop-blur max-md:flex-row max-md:justify-end print:hidden",
        className
      )}
      {...props}
    />
  )
}
