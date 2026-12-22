import { InvoicesView } from "@/components/invoices/invoices-view"
import { SiteHeader } from "@/components/site-header"

export default function InvoicesPage() {
  return (
    <>
      <SiteHeader title="Invoices" showNewInvoice={false} />
      <div className="flex flex-1 flex-col gap-4 p-4 lg:p-6">
        <InvoicesView />
      </div>
    </>
  )
}
