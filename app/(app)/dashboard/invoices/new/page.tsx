import { InvoiceForm } from "@/components/invoices/invoice-form"
import { SiteHeader } from "@/components/site-header"

export default function NewInvoicePage() {
  return (
    <>
      <SiteHeader title="New invoice" showNewInvoice={false} />
      <div className="flex flex-1 flex-col gap-4 p-4 lg:p-6">
        <InvoiceForm />
      </div>
    </>
  )
}
