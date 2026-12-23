"use client"

import { useData } from "@/components/data-provider"
import { InvoiceForm } from "@/components/invoices/invoice-form"
import { InvoiceNotFound } from "@/components/invoices/invoice-not-found"

export function InvoiceEditView({ id }: { id: string }) {
  const { getInvoice } = useData()
  const invoice = getInvoice(id)

  if (!invoice)
    return (
      <InvoiceNotFound
        title="Invoice not found"
        description="This invoice doesn't exist or was deleted, so there's nothing to edit."
        action={{ href: "/dashboard/invoices", label: "Back to invoices" }}
      />
    )

  if (invoice.status === "paid")
    return (
      <InvoiceNotFound
        title="Paid invoices can't be edited"
        description={`${invoice.id} is already paid. Open it to view or download it.`}
        action={{ href: `/dashboard/invoices/${invoice.id}`, label: "View invoice" }}
      />
    )

  // key: remount with fresh values if the route switches to another invoice.
  return <InvoiceForm key={invoice.id} invoice={invoice} />
}
