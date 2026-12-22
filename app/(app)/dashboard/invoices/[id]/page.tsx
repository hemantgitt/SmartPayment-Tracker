import type { Metadata } from "next"

import { InvoiceDetailView } from "@/components/invoices/invoice-detail-view"
import { SiteHeader } from "@/components/site-header"

export const metadata: Metadata = { title: "Invoice" }

export default async function InvoicePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  return (
    <>
      <SiteHeader title="Invoice" showNewInvoice={false} backHref="/dashboard/invoices" />
      <div className="flex flex-1 flex-col gap-4 p-4 lg:p-6">
        <InvoiceDetailView id={decodeURIComponent(id)} />
      </div>
    </>
  )
}
