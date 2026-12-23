import type { InvoiceDocumentProps } from "@/components/invoices/invoice-document"
import { getInvoiceLineItems, isIntraState } from "@/lib/data-helpers"
import { calculateInvoice } from "@/lib/invoice-calc"
import type { Client, Invoice } from "@/lib/mock-data"

/** Everything InvoiceDocument needs to draw a saved invoice. */
export function toDocumentProps(inv: Invoice, client: Client | undefined): InvoiceDocumentProps {
  const intraState = client ? isIntraState(client) : null
  const items = getInvoiceLineItems(inv)
  return {
    number: inv.id,
    status: inv.status,
    issueDate: inv.issueDate,
    dueDate: inv.dueDate,
    client,
    items,
    totals: calculateInvoice(items, intraState === true),
    intraState,
    notes: inv.notes,
    paidDate: inv.paidDate,
  }
}
