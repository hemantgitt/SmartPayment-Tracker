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
      <SiteHeader title="Invoices" showNewInvoice={false} />
      <div className="flex flex-1 flex-col gap-4 p-4 lg:p-6">
        <InvoicesView key={initialTab} initialTab={initialTab} />
      </div>
    </>
  )
}
