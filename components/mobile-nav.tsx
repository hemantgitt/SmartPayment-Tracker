"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  FileTextIcon,
  HomeIcon,
  PlusIcon,
  SettingsIcon,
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
  { title: "Settings", url: "/dashboard/settings", icon: SettingsIcon },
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
      className="fixed inset-x-0 bottom-0 z-40 border-t bg-card pb-[env(safe-area-inset-bottom)] md:hidden print:hidden"
    >
      <ul className="mx-auto grid h-16 max-w-md grid-cols-5 items-center px-1">
        {tabs.slice(0, 2).map((t) => (
          <TabLink key={t.url} {...t} active={isActive(pathname, t.url)} />
        ))}
        <li className="flex justify-center">
          <Link
            href={NEW_INVOICE}
            aria-label="New invoice"
            aria-current={pathname.startsWith(NEW_INVOICE) ? "page" : undefined}
            className={buttonVariants({
              size: "icon-lg",
              className: "-mt-5 size-14 rounded-full shadow-lg ring-4 ring-card max-md:size-14",
            })}
          >
            <PlusIcon className="size-6" />
          </Link>
        </li>
        {tabs.slice(2).map((t) => (
          <TabLink key={t.url} {...t} active={isActive(pathname, t.url)} />
        ))}
      </ul>
    </nav>
  )
}

function TabLink({
  title,
  url,
  icon: Icon,
  active,
}: {
  title: string
  url: string
  icon: typeof HomeIcon
  active: boolean
}) {
  return (
    <li>
      <Link
        href={url}
        aria-current={active ? "page" : undefined}
        className={cn(
          "flex h-14 flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors",
          active ? "text-primary" : "text-muted-foreground active:text-foreground"
        )}
      >
        <Icon className="size-5" />
        {title}
      </Link>
    </li>
  )
}
