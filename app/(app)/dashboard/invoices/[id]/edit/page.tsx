import type { Metadata } from "next"

import { InvoiceEditView } from "@/components/invoices/invoice-edit-view"
import { SiteHeader } from "@/components/site-header"

export const metadata: Metadata = { title: "Edit invoice" }

export default async function EditInvoicePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  return (
    <>
      <SiteHeader title="Edit invoice" showNewInvoice={false} backHref="/dashboard/invoices" />
      <div className="flex flex-1 flex-col gap-4 p-4 lg:p-6">
        <InvoiceEditView id={decodeURIComponent(id)} />
      </div>
    </>
  )
}
