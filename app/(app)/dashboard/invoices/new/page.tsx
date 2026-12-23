import type { Metadata } from "next"

import { InvoiceForm } from "@/components/invoices/invoice-form"
import { SiteHeader } from "@/components/site-header"

export const metadata: Metadata = { title: "New invoice" }

export default async function NewInvoicePage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}) {
  const { client } = await searchParams
  return (
    <>
      <SiteHeader title="New invoice" showNewInvoice={false} backHref="/dashboard/invoices" hideSearch hideBell />
      <div className="flex flex-1 flex-col gap-4 p-4 lg:p-6">
        <InvoiceForm initialClientId={typeof client === "string" ? client : undefined} />
      </div>
    </>
  )
}
