import { FileTextIcon, LayoutDashboardIcon, UsersIcon } from "lucide-react"

/** Main pages, shared by the top bar and the search palette. */
export const navLinks = [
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

/** Shared page width + side padding: header, page title and cards all use this. */
export const pageContainer = "mx-auto w-full max-w-[1400px] px-6"
