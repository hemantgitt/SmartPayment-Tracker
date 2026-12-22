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
import { cn } from "@/lib/utils"

const NEW_INVOICE = "/dashboard/invoices/new"

const left = [
  { title: "Home", url: "/", icon: HomeIcon },
  { title: "Invoices", url: "/dashboard/invoices", icon: FileTextIcon },
]
const right = [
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
 * Bottom tab bar for phones. Only rendered by the (app) layout, so it never
 * appears on login, signup or the public invoice page.
 */
export function MobileNav() {
  const pathname = usePathname()

  const renderItem = ({ title, url, icon: Icon }: (typeof left)[number]) => {
    const active = isActive(pathname, url)
    return (
      <li key={url} className="flex-1">
        <Link
          href={url}
          aria-current={active ? "page" : undefined}
          className={buttonVariants({
            variant: "ghost",
            className: cn(
              "h-14 w-full flex-col gap-0.5 rounded-xl text-[0.7rem] max-md:h-14",
              active
                ? "text-foreground [&_svg]:stroke-[2.5]"
                : "text-muted-foreground"
            ),
          })}
        >
          <Icon className="size-5" />
          {title}
        </Link>
      </li>
    )
  }

  return (
    <nav
      aria-label="Primary"
      className="fixed inset-x-0 bottom-0 z-40 border-t bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden print:hidden"
    >
      <ul className="mx-auto flex h-16 max-w-md items-center px-2">
        {left.map(renderItem)}
        <li className="flex flex-1 justify-center">
          <Link
            href={NEW_INVOICE}
            aria-label="New invoice"
            aria-current={pathname.startsWith(NEW_INVOICE) ? "page" : undefined}
            className={buttonVariants({
              size: "icon-lg",
              className: "size-12 rounded-full shadow-md max-md:size-12",
            })}
          >
            <PlusIcon className="size-6" />
          </Link>
        </li>
        {right.map(renderItem)}
      </ul>
    </nav>
  )
}
