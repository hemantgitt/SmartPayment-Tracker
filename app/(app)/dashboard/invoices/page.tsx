import type { Metadata } from "next"

import { InvoicesView, type InvoiceTab } from "@/components/invoices/invoices-view"
import { SiteHeader } from "@/components/site-header"

export const metadata: Metadata = { title: "Invoices" }

const TABS: InvoiceTab[] = ["all", "draft", "sent", "unpaid", "paid", "overdue"]

export default async function InvoicesPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}) {
  const { status } = await searchParams
  const initialTab = TABS.find((t) => t === status) ?? "all"
  return (
    <>
      {/* App bar for phones/tablets; from xl the in-page title replaces it. */}
      <div className="contents xl:hidden">
        <SiteHeader title="Invoices" showNewInvoice={false} hideSearch />
      </div>
      <div className="mx-auto flex w-full max-w-[1400px] flex-1 flex-col gap-5 p-4 lg:px-6 lg:py-6">
        <InvoicesView key={initialTab} initialTab={initialTab} />
      </div>
    </>
  )
}
