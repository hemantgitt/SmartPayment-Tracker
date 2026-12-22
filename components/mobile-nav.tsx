"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  FileTextIcon,
  HomeIcon,
  PlusIcon,
  Settings2Icon,
  UsersIcon,
} from "lucide-react"

import { buttonVariants } from "@/components/ui/button"
import { isPushedScreen } from "@/lib/nav"
import { cn } from "@/lib/utils"

const NEW_INVOICE = "/dashboard/invoices/new"

const tabs = [
  { title: "Home", url: "/", icon: HomeIcon },
  { title: "Invoices", url: "/dashboard/invoices", icon: FileTextIcon },
  { title: "Clients", url: "/dashboard/clients", icon: UsersIcon },
  { title: "Settings", url: "/dashboard/settings", icon: Settings2Icon },
]

function isActive(pathname: string, url: string) {
  if (url === "/") return pathname === "/"
  // "New invoice" has its own button, so it shouldn't light up "Invoices".
  if (url === "/dashboard/invoices" && pathname.startsWith(NEW_INVOICE))
    return false
  return pathname === url || pathname.startsWith(url + "/")
}

/**
 * Floating tab bar for phones: a pill of four tabs (the active one shows its
 * label) and a separate round "+" for a new invoice. Only rendered by the (app)
 * layout, so it never appears on login, signup or the public invoice page.
 */
export function MobileNav() {
  const pathname = usePathname()
  if (isPushedScreen(pathname)) return null

  return (
    <nav
      aria-label="Primary"
      className="pointer-events-none fixed inset-x-0 bottom-0 z-40 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:hidden print:hidden"
    >
      <div className="pointer-events-auto mx-auto flex max-w-md items-center gap-2">
        <ul className="flex h-14 flex-1 items-center justify-between rounded-full bg-card/95 px-1.5 shadow-lg ring-1 ring-foreground/10 backdrop-blur">
          {tabs.map(({ title, url, icon: Icon }) => {
            const active = isActive(pathname, url)
            return (
              <li key={url}>
                <Link
                  href={url}
                  aria-label={title}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex h-11 items-center justify-center gap-2 rounded-full px-3.5 text-sm font-medium transition-colors",
                    active
                      ? "bg-muted text-foreground"
                      : "text-muted-foreground active:bg-muted/60"
                  )}
                >
                  <Icon className="size-5" />
                  {active && title}
                </Link>
              </li>
            )
          })}
        </ul>
        <Link
          href={NEW_INVOICE}
          aria-label="New invoice"
          aria-current={pathname.startsWith(NEW_INVOICE) ? "page" : undefined}
          className={buttonVariants({
            size: "icon-lg",
            className: "size-14 shrink-0 rounded-full shadow-lg max-md:size-14",
          })}
        >
          <PlusIcon className="size-6" />
        </Link>
      </div>
    </nav>
  )
}
