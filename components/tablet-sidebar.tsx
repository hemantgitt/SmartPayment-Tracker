"use client"

import * as React from "react"

import { useSidebar } from "@/components/ui/sidebar"

/**
 * Collapses the sidebar to its icon rail on tablets and small laptops (768 to
 * 1199px) and restores it on larger desktops. Only reacts when the breakpoint is crossed, so a manual toggle
 * inside a range is respected.
 */
export function TabletSidebar() {
  const { setOpen } = useSidebar()

  React.useEffect(() => {
    const mql = window.matchMedia(
      "(min-width: 768px) and (max-width: 1199.98px)"
    )
    const apply = () => setOpen(!mql.matches)
    apply()
    mql.addEventListener("change", apply)
    return () => mql.removeEventListener("change", apply)
  }, [setOpen])

  return null
}
