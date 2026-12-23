import { SiteHeader } from "@/components/site-header"
import { Skeleton } from "@/components/ui/skeleton"
import { pageContainer } from "@/components/nav-links"
import { cn } from "cn"

// Placeholders shown at once while a page streams in. They only use grey blocks, no data, so they render instantly.

const card = "rounded-3xl bg-card p-5 shadow-sm ring-1 ring-foreground/5"

/** Phone home: mirrors MobileHome (header, revenue card, 2x2 tiles, recent invoices). */
export function MobileHomeSkeleton() {
  return (
    <div className="flex flex-col gap-4 p-4 pb-6 md:hidden" aria-busy="true">
      <div className="flex items-center justify-between pt-[env(safe-area-inset-top)]">
        <Skeleton className="h-9 w-32" />
        <div className="flex gap-2">
          <Skeleton className="size-11 rounded-full" />
          <Skeleton className="size-11 rounded-full" />
          <Skeleton className="size-11 rounded-full" />
        </div>
      </div>
      <div className={cn(card, "flex flex-col gap-3 p-4")}>
        <Skeleton className="h-4 w-36" />
        <Skeleton className="h-10 w-48" />
        <Skeleton className="h-4 w-28" />
        <Skeleton className="h-24 w-full" />
      </div>
      <div className="grid grid-cols-2 gap-3">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className={cn(card, "flex flex-col gap-2 p-4")}>
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-6 w-20" />
            <Skeleton className="h-1 w-full rounded-full" />
          </div>
        ))}
      </div>
      <Skeleton className="h-6 w-40" />
      <div className="flex gap-2">
        {[24, 16, 20, 20].map((w, i) => (
          <Skeleton key={i} className="h-8 rounded-full" style={{ width: w * 4 }} />
        ))}
      </div>
      {Array.from({ length: 4 }).map((_, i) => (
        <div key={i} className={cn(card, "flex items-center gap-3 p-3.5")}>
          <Skeleton className="size-10 rounded-full" />
          <div className="flex flex-1 flex-col gap-2">
            <Skeleton className="h-4 w-2/3" />
            <Skeleton className="h-3 w-1/2" />
          </div>
        </div>
      ))}
    </div>
  )
}

export function DashboardSkeleton() {
  return (
    <div className={cn(pageContainer, "flex flex-col gap-5 py-6 pb-10 max-md:px-4")} aria-busy="true">
      <div className="flex items-center justify-between gap-4">
        <div className="flex flex-col gap-2">
          <Skeleton className="h-7 w-44" />
          <Skeleton className="h-4 w-32" />
        </div>
        <Skeleton className="h-9 w-40 rounded-full" />
      </div>
      <div className="grid gap-4 @4xl/main:grid-cols-2 lg:grid-cols-2">
        <div className="flex flex-col gap-4">
          <div className={cn(card, "flex h-72 flex-col gap-4")}>
            <Skeleton className="h-6 w-40" />
            <Skeleton className="h-10 w-56" />
            <Skeleton className="mt-auto h-2 w-full rounded-full" />
            <div className="grid grid-cols-4 gap-3">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-10" />
              ))}
            </div>
          </div>
          <div className={cn(card, "h-80")}>
            <Skeleton className="mb-4 h-6 w-36" />
            <Skeleton className="h-60 w-full" />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className={cn(card, "h-44")}>
              <Skeleton className="h-6 w-24" />
              <Skeleton className="mt-5 h-8 w-32" />
              <Skeleton className="mt-5 h-6 w-28 rounded-full" />
            </div>
          ))}
          <div className={cn(card, "col-span-2 flex flex-col gap-3")}>
            <Skeleton className="h-6 w-40" />
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-12 w-full" />
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

/** Title row, a toolbar and a list of rows (Invoices, Clients). */
export function ListSkeleton({ title, rows = 8 }: { title: string; rows?: number }) {
  return (
    <>
      <SiteHeader title={title} showNewInvoice={false} />
      <div className="mx-auto flex w-full max-w-[1400px] flex-1 flex-col gap-5 p-4 lg:px-6 lg:py-6" aria-busy="true">
        <div className="flex items-center justify-between gap-4">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-9 w-32" />
        </div>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-24 rounded-2xl" />
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          <Skeleton className="h-9 w-full lg:ml-auto lg:w-60" />
          <Skeleton className="h-9 w-40" />
          <Skeleton className="h-9 w-40" />
        </div>
        <div className="flex flex-col divide-y rounded-2xl border">
          {Array.from({ length: rows }).map((_, i) => (
            <div key={i} className="flex items-center gap-4 p-4">
              <Skeleton className="size-9 shrink-0 rounded-full md:hidden" />
              <Skeleton className="h-4 w-28" />
              <Skeleton className="h-4 flex-1" />
              <Skeleton className="hidden h-4 w-24 sm:block" />
              <Skeleton className="h-6 w-20 rounded-full" />
            </div>
          ))}
        </div>
      </div>
    </>
  )
}

/** One invoice sheet (view and edit/new). */
export function DocumentSkeleton({ title }: { title: string }) {
  return (
    <>
      <SiteHeader title={title} showNewInvoice={false} backHref="/dashboard/invoices" />
      <div className="flex flex-1 flex-col gap-4 p-4 lg:p-6" aria-busy="true">
        <Skeleton className="h-9 w-40" />
        <div className="mx-auto w-full max-w-3xl rounded-2xl bg-card p-8 shadow-sm ring-1 ring-foreground/5">
          <div className="flex justify-between">
            <Skeleton className="h-14 w-48" />
            <Skeleton className="h-8 w-32" />
          </div>
          <Skeleton className="mt-8 h-20 w-full" />
          <div className="mt-6 flex flex-col gap-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-8 w-full" />
            ))}
          </div>
          <Skeleton className="mt-8 ml-auto h-24 w-60" />
        </div>
      </div>
    </>
  )
}

export function SettingsSkeleton() {
  return (
    <>
      <SiteHeader title="Settings" showNewInvoice={false} />
      <div className="mx-auto flex w-full max-w-[1400px] flex-1 flex-col gap-5 p-4 lg:px-6 lg:py-6" aria-busy="true">
        <Skeleton className="h-8 w-40" />
        <div className="grid gap-6 lg:grid-cols-[14rem_1fr]">
          <div className="flex gap-2 lg:flex-col">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-12 w-full" />
            ))}
          </div>
          <div className="flex flex-col gap-4 rounded-2xl border p-5">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="flex flex-col gap-2">
                <Skeleton className="h-4 w-28" />
                <Skeleton className="h-9 w-full" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </>
  )
}

/** Phone Clients page: header, search + Add, summary, chips and client cards. */
export function ClientsMobileSkeleton() {
  return (
    <div className="md:hidden" aria-busy="true">
      <SiteHeader title="Clients" hideSearch />
      <div className="flex flex-col gap-4 p-4">
        <Skeleton className="h-4 w-20" />
        <div className="flex gap-2">
          <Skeleton className="h-11 flex-1 rounded-full" />
          <Skeleton className="h-11 w-24 rounded-full" />
        </div>
        <Skeleton className="h-14 w-full rounded-2xl" />
        <div className="flex gap-2">
          {[16, 24, 24].map((w, i) => (
            <Skeleton key={i} className="h-9 rounded-full" style={{ width: w * 4 }} />
          ))}
        </div>
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className={cn(card, "flex items-center gap-3 p-3")}>
            <Skeleton className="size-11 rounded-full" />
            <div className="flex flex-1 flex-col gap-2">
              <Skeleton className="h-4 w-1/2" />
              <Skeleton className="h-3 w-2/3" />
            </div>
            <Skeleton className="h-8 w-16" />
          </div>
        ))}
      </div>
    </div>
  )
}

/** Phone Invoices page: summary card, search + filter, chips and month-grouped cards. */
export function InvoicesMobileSkeleton() {
  return (
    <div className="md:hidden" aria-busy="true">
      <SiteHeader title="Invoices" showNewInvoice={false} hideSearch />
      <div className="flex flex-col gap-4 p-4">
        <Skeleton className="h-20 w-full rounded-2xl" />
        <div className="flex gap-2">
          <Skeleton className="h-11 flex-1 rounded-full" />
          <Skeleton className="size-11 rounded-full" />
        </div>
        <div className="flex gap-2">
          {[14, 22, 22, 18, 18].map((w, i) => (
            <Skeleton key={i} className="h-11 rounded-full" style={{ width: w * 4 }} />
          ))}
        </div>
        <Skeleton className="h-3 w-28" />
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className={cn(card, "flex items-center gap-3 p-3")}>
            <Skeleton className="size-11 rounded-full" />
            <div className="flex flex-1 flex-col gap-2">
              <Skeleton className="h-4 w-1/2" />
              <Skeleton className="h-3 w-3/4" />
            </div>
            <Skeleton className="h-5 w-16" />
          </div>
        ))}
      </div>
    </div>
  )
}
