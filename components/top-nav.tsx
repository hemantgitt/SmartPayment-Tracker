"use client"

import * as React from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { BellIcon, LayoutDashboardIcon, Settings2Icon } from "lucide-react"

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { buttonVariants } from "@/components/ui/button"
import { LogoMark } from "@/components/logo"
import { initialsOf, ProfileDialog } from "@/components/profile-dialog"
import { ThemeToggle } from "@/components/theme-toggle"
import { currentUser, getDashboardStats } from "@/lib/mock-data"
import { cn } from "@/lib/utils"

const links = [
  { title: "Dashboard", href: "/", match: (p: string) => p === "/" },
  {
    title: "Invoices",
    href: "/dashboard/invoices",
    match: (p: string) => p.startsWith("/dashboard/invoices"),
  },
  {
    title: "Clients",
    href: "/dashboard/clients",
    match: (p: string) => p.startsWith("/dashboard/clients"),
  },
]

const round =
  "size-9 rounded-full bg-card ring-1 ring-foreground/5 hover:bg-card/70"

/** Desktop (1200px+) top bar. Below that, the sidebar rail / mobile nav are used. */
export function TopNav() {
  const pathname = usePathname()
  const [profileOpen, setProfileOpen] = React.useState(false)
  const [, setVersion] = React.useState(0) // re-render after the profile is saved
  const overdue = getDashboardStats().overdue.count
  return (
    <header className="sticky top-0 z-30 hidden items-center gap-6 bg-background/80 px-6 py-2.5 backdrop-blur xl:flex print:hidden">
      <Link href="/" className="flex items-center gap-3">
        <LogoMark className="size-9" />
        <span className="text-lg font-semibold tracking-tight">Paylane</span>
      </Link>

      <nav className="mx-auto flex items-center gap-2">
        {links.map((l) => {
          const active = l.match(pathname)
          return (
            <Link
              key={l.title}
              href={l.href}
              className={cn(
                "flex h-9 items-center gap-2 rounded-full px-4 text-sm transition-colors",
                active
                  ? "bg-zinc-900 text-white dark:bg-white dark:text-zinc-900"
                  : "bg-card text-muted-foreground ring-1 ring-foreground/5 hover:text-foreground"
              )}
            >
              {l.title === "Dashboard" && (
                <LayoutDashboardIcon className="size-4" />
              )}
              {l.title}
            </Link>
          )
        })}
      </nav>

      <div className="flex items-center gap-2">
        <ThemeToggle variant="outline" className={round} />
        {/* Display only: no click action. */}
        <span
          role="img"
          aria-label={
            overdue ? `${overdue} overdue invoices` : "No overdue invoices"
          }
          className={cn(
            "relative flex items-center justify-center bg-card text-foreground ring-1 ring-foreground/5",
            round
          )}
        >
          <BellIcon className="size-4" />
          {overdue > 0 && (
            <span className="absolute top-2 right-2.5 size-2 rounded-full bg-destructive ring-2 ring-card" />
          )}
        </span>
        <Link
          href="/dashboard/settings"
          aria-label="Settings"
          className={cn(
            buttonVariants({ variant: "ghost", size: "icon" }),
            round
          )}
        >
          <Settings2Icon />
        </Link>
        <button
          type="button"
          aria-label="Open profile"
          onClick={() => setProfileOpen(true)}
          className="rounded-full outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <Avatar className="size-9">
            <AvatarImage src={currentUser.avatar} alt={currentUser.name} />
            <AvatarFallback className="bg-primary text-primary-foreground">
              {initialsOf(currentUser.name)}
            </AvatarFallback>
          </Avatar>
        </button>
        <ProfileDialog
          open={profileOpen}
          onOpenChange={setProfileOpen}
          onSaved={() => setVersion((v) => v + 1)}
        />
      </div>
    </header>
  )
}
