"use client"

import * as React from "react"
import { SearchIcon } from "lucide-react"

import { NotificationsBell } from "@/components/notifications-bell"
import { LazySearchPalette } from "@/components/lazy-dialogs"
import { Button } from "@/components/ui/button"

const circle = "size-9 rounded-full border bg-card hover:bg-card/70"

/** Phone app bar: search and notifications, same look as the dashboard's. */
export function MobileHeaderActions() {
  const [open, setOpen] = React.useState(false)
  return (
    <div className="flex items-center gap-2 md:hidden">
      <Button
        variant="ghost"
        size="icon"
        className={circle}
        aria-label="Search"
        onClick={() => setOpen(true)}
      >
        <SearchIcon />
      </Button>
      <LazySearchPalette open={open} onOpenChange={setOpen} />
      <NotificationsBell className={circle} />
    </div>
  )
}
