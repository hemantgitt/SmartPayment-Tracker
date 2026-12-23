"use client"

import * as React from "react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import {
  FileTextIcon,
  LayoutDashboardIcon,
  LogOutIcon,
  PlusIcon,
  SearchIcon,
  Settings2Icon,
  UserRoundIcon,
  UsersIcon,
} from "lucide-react"
import { toast } from "sonner"

import { logoutAction } from "@/app/actions/auth"

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button, buttonVariants } from "@/components/ui/button"
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Kbd } from "@/components/ui/kbd"
import { LogoMark } from "@/components/logo"
import { ProfileDialog } from "@/components/profile-dialog"
import { NotificationsBell } from "@/components/notifications-bell"
import { ThemeToggle } from "@/components/theme-toggle"
import { useData } from "@/components/data-provider"
import { useUser } from "@/components/user-provider"
import { cn, initialsOf } from "@/lib/utils"

/** Shared page width + side padding: header, page title and cards all use this. */
export const pageContainer = "mx-auto w-full max-w-[1400px] px-6"

const links = [
  {
    title: "Dashboard",
    href: "/",
    icon: LayoutDashboardIcon,
    match: (p: string) => p === "/",
  },
  {
    title: "Invoices",
    href: "/dashboard/invoices",
    icon: FileTextIcon,
    match: (p: string) => p.startsWith("/dashboard/invoices"),
  },
  {
    title: "Clients",
    href: "/dashboard/clients",
    icon: UsersIcon,
    match: (p: string) => p.startsWith("/dashboard/clients"),
  },
]

export function SearchPalette({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (o: boolean) => void
}) {
  const router = useRouter()
  const { clients, invoices, getClientName } = useData()
  const go = (href: string) => {
    onOpenChange(false)
    router.push(href)
  }
  return (
    <CommandDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Search"
      description="Jump to a page, client or invoice"
    >
      <Command>
        <CommandInput placeholder="Search pages, clients, invoices…" />
        <CommandList>
          <CommandEmpty>No results found.</CommandEmpty>
          <CommandGroup heading="Pages">
            {[
              ...links,
              {
                title: "Settings",
                href: "/dashboard/settings",
                icon: Settings2Icon,
              },
            ].map((l) => (
              <CommandItem
                key={l.href}
                value={`page ${l.title}`}
                onSelect={() => go(l.href)}
              >
                <l.icon /> {l.title}
              </CommandItem>
            ))}
          </CommandGroup>
          <CommandGroup heading="Clients">
            {clients.map((c) => (
              <CommandItem
                key={c.id}
                value={`client ${c.name} ${c.email}`}
                onSelect={() => go("/dashboard/clients")}
              >
                <UsersIcon /> {c.name}
              </CommandItem>
            ))}
          </CommandGroup>
          <CommandGroup heading="Invoices">
            {invoices.map((inv) => (
              <CommandItem
                key={inv.id}
                value={`invoice ${inv.id} ${getClientName(inv.clientId)}`}
                onSelect={() => go(`/dashboard/invoices/${inv.id}`)}
              >
                <FileTextIcon />
                <span>{inv.id}</span>
                <span className="text-muted-foreground">
                  {getClientName(inv.clientId)}
                </span>
              </CommandItem>
            ))}
          </CommandGroup>
        </CommandList>
      </Command>
    </CommandDialog>
  )
}

/** Desktop (1200px+) top bar. Below that, the sidebar rail / mobile nav are used. */
export function TopNav() {
  const pathname = usePathname()
  const router = useRouter()
  const user = useUser()
  const [profileOpen, setProfileOpen] = React.useState(false)
  const [searchOpen, setSearchOpen] = React.useState(false)
  const [mac, setMac] = React.useState(false)
  const [, setVersion] = React.useState(0) // re-render after the profile is saved

  React.useEffect(() => {
    setMac(/Mac|iPhone|iPad/.test(navigator.platform))
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault()
        setSearchOpen((o) => !o)
      }
    }
    document.addEventListener("keydown", onKey)
    return () => document.removeEventListener("keydown", onKey)
  }, [])

  return (
    <header className="sticky top-0 z-30 hidden h-16 shrink-0 border-b bg-background/70 backdrop-blur-xl supports-[backdrop-filter]:bg-background/60 xl:block print:hidden">
      <div className={cn(pageContainer, "flex h-full items-center gap-6")}>
        <Link href="/" className="flex items-center gap-3">
          <LogoMark className="size-9" />
          <span className="text-lg font-semibold tracking-tight">Paylane</span>
        </Link>

        <nav
          aria-label="Main"
          className="mx-auto inline-flex items-center gap-1 rounded-full bg-muted p-1 ring-1 ring-foreground/5"
        >
          {links.map((l) => {
            const active = l.match(pathname)
            return (
              <Link
                key={l.title}
                href={l.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex h-8 items-center gap-2 rounded-full px-4 text-sm font-medium transition-colors",
                  active
                    ? "bg-primary text-primary-foreground shadow-md shadow-primary/30"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <l.icon className="size-3.5" />
                {l.title}
              </Link>
            )
          })}
        </nav>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            className="h-9 w-56 justify-start gap-2 text-muted-foreground"
            onClick={() => setSearchOpen(true)}
          >
            <SearchIcon />
            <span className="flex-1 text-left font-normal">Search…</span>
            <Kbd>{mac ? "⌘" : "Ctrl"} K</Kbd>
          </Button>
          <SearchPalette open={searchOpen} onOpenChange={setSearchOpen} />

          {!pathname.startsWith("/dashboard/settings") && (
            <Link
              href="/dashboard/invoices/new"
              className={buttonVariants({ className: "h-9" })}
            >
              <PlusIcon /> New invoice
            </Link>
          )}

          <ThemeToggle variant="ghost" />

          <NotificationsBell />

          <DropdownMenu>
            <DropdownMenuTrigger
              aria-label="Account menu"
              className="rounded-full outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              <Avatar className="size-9">
                <AvatarImage src={user.image} alt={user.name} />
                <AvatarFallback className="bg-primary text-primary-foreground">
                  {initialsOf(user.name)}
                </AvatarFallback>
              </Avatar>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="min-w-52">
              <DropdownMenuGroup>
                <DropdownMenuLabel className="flex flex-col">
                  <span className="text-sm font-medium text-foreground">
                    {user.name}
                  </span>
                  <span className="text-xs font-normal text-muted-foreground">
                    {user.email}
                  </span>
                </DropdownMenuLabel>
              </DropdownMenuGroup>
              <DropdownMenuSeparator />
              <DropdownMenuGroup>
                <DropdownMenuItem onClick={() => setProfileOpen(true)}>
                  <UserRoundIcon /> Profile
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => router.push("/dashboard/settings")}
                >
                  <Settings2Icon /> Settings
                </DropdownMenuItem>
              </DropdownMenuGroup>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={async () => {
                  await logoutAction()
                  toast.success("Logged out")
                  router.push("/login")
                  router.refresh()
                }}
              >
                <LogOutIcon /> Log out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <ProfileDialog
            open={profileOpen}
            onOpenChange={setProfileOpen}
            onSaved={() => setVersion((v) => v + 1)}
          />
        </div>
      </div>
    </header>
  )
}
