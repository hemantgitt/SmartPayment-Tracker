"use client"

import { DownloadIcon, SmartphoneIcon } from "lucide-react"

import {
  InvoiceDocument,
  upiLink,
} from "@/components/invoices/invoice-document"
import { toDocumentProps } from "@/components/invoices/invoice-document-data"
import { InvoiceNotFound } from "@/components/invoices/invoice-not-found"
import { Button, buttonVariants } from "@/components/ui/button"
import { calculateInvoice } from "@/lib/invoice-calc"
import { getInvoiceLineItems } from "@/lib/data-helpers"
import type { Business, Client, Invoice } from "@/lib/types"

export function PublicInvoiceView({
  invoice,
  client,
  business,
}: {
  invoice: Invoice | null
  client: Client | undefined
  business: Business | null
}) {
  if (!invoice || !business)
    return (
      <div className="mx-auto w-full max-w-md">
        <InvoiceNotFound
          title="Invoice not found"
          description="This link is invalid or the invoice is no longer available. Please check the link or ask the sender for a new one."
        />
      </div>
    )

  const props = toDocumentProps(invoice, client, business)
  // No UPI ID in Settings -> there is nothing to pay to, so no button.
  const canPay = (invoice.status === "sent" || invoice.status === "overdue") && !!business.upiId
  const totalPaise = calculateInvoice(
    getInvoiceLineItems(invoice),
    props.intraState === true
  ).totalPaise

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-4 pb-24 print:pb-0">
      <InvoiceDocument {...props} />
      {/* Sticky action bar (not part of the printed page) */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t bg-background/90 px-4 py-3 backdrop-blur print:hidden">
        <div className="mx-auto flex max-w-3xl items-center justify-end gap-2">
          <Button variant="outline" onClick={() => window.print()}>
            <DownloadIcon />
            Download PDF
          </Button>
          {canPay && (
            <a
              href={upiLink(business, invoice.id, totalPaise)}
              className={buttonVariants()}
            >
              <SmartphoneIcon />
              Pay now
            </a>
          )}
        </div>
      </div>
    </div>
  )
}
