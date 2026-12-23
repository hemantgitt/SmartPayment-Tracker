import Link from "next/link"
import { ArrowLeftIcon, PlusIcon } from "lucide-react"

import { buttonVariants } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { MobileHeaderActions } from "@/components/mobile-header-actions"
import { ThemeToggle } from "@/components/theme-toggle"
import { SidebarTrigger } from "@/components/ui/sidebar"

export function SiteHeader({
  title,
  showNewInvoice = true,
  backHref,
  hideSearch,
  hideBell,
}: {
  title: string
  showNewInvoice?: boolean
  /** Phones: show a back arrow to this page (sub-pages like New invoice). */
  backHref?: string
  /** Phones: drop the header search icon (the page has its own search). */
  hideSearch?: boolean
  /** Phones: drop the notifications bell. */
  hideBell?: boolean
}) {
  return (
    <header className="flex h-(--header-height) shrink-0 items-center gap-2 border-b transition-[width,height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-(--header-height) max-md:sticky max-md:top-0 max-md:z-30 max-md:h-[calc(3rem+env(safe-area-inset-top))] max-md:bg-background/90 max-md:pt-[env(safe-area-inset-top)] max-md:backdrop-blur xl:border-b-0 print:hidden">
      <div className="flex w-full items-center gap-1 px-4 lg:gap-2 lg:px-6">
        {backHref && (
          <Link
            href={backHref}
            aria-label="Back"
            className={buttonVariants({
              variant: "ghost",
              size: "icon",
              className: "-ml-2 md:hidden",
            })}
          >
            <ArrowLeftIcon />
          </Link>
        )}
        <SidebarTrigger className="-ml-1 max-md:hidden xl:hidden" />
        <Separator
          orientation="vertical"
          className="mx-2 h-4 max-md:hidden xl:hidden data-vertical:self-auto"
        />
        <h1 className="text-base font-medium max-md:truncate max-md:text-lg max-md:font-semibold xl:text-xl xl:font-semibold xl:tracking-tight">
          {title}
        </h1>
        <div className="ml-auto flex items-center gap-2 xl:hidden">
          <ThemeToggle className="max-md:hidden" />
          <MobileHeaderActions hideSearch={hideSearch} hideBell={hideBell} />
        </div>
        {showNewInvoice && (
          <Link
            href="/dashboard/invoices/new"
            className={buttonVariants({
              size: "sm",
              className: "max-md:hidden",
            })}
          >
            <PlusIcon />
            <span className="hidden sm:inline">New Invoice</span>
          </Link>
        )}
      </div>
    </header>
  )
}
