"use client"

import * as React from "react"

import { cn } from "@/lib/utils"

/**
 * Desktop (lg+): the page itself never scrolls. This box is sized to the space left below it
 * and the page's html scroll is locked, so panes inside it scroll instead. Below lg it is a normal block.
 */
export function ViewportLock({ className, ...props }: React.ComponentProps<"div">) {
  const ref = React.useRef<HTMLDivElement>(null)

  React.useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const mq = window.matchMedia("(min-width: 1024px)")
    const html = document.documentElement
    const apply = () => {
      if (!mq.matches) {
        html.style.overflow = ""
        el.style.height = ""
        return
      }
      html.style.overflow = "hidden"
      window.scrollTo(0, 0)
      const top = el.getBoundingClientRect().top + window.scrollY
      el.style.height = `${Math.max(320, window.innerHeight - top - 24)}px`
    }
    apply()
    window.addEventListener("resize", apply)
    mq.addEventListener("change", apply)
    return () => {
      window.removeEventListener("resize", apply)
      mq.removeEventListener("change", apply)
      html.style.overflow = ""
      el.style.height = ""
    }
  }, [])

  return <div ref={ref} className={cn("lg:flex-none lg:overflow-hidden", className)} {...props} />
}
