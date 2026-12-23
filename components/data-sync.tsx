"use client"

import * as React from "react"
import { useRouter } from "next/navigation"

/** Re-reads the database when the app comes back to the foreground, so a phone and a laptop stay in step. */
export function DataSync() {
  const router = useRouter()
  React.useEffect(() => {
    let last = Date.now()
    const onVisible = () => {
      if (document.visibilityState !== "visible") return
      if (Date.now() - last < 15_000) return // not more than once every 15 s
      last = Date.now()
      router.refresh()
    }
    document.addEventListener("visibilitychange", onVisible)
    window.addEventListener("focus", onVisible)
    return () => {
      document.removeEventListener("visibilitychange", onVisible)
      window.removeEventListener("focus", onVisible)
    }
  }, [router])
  return null
}
