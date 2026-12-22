"use client"

import { DownloadIcon } from "lucide-react"

import { InvoiceDocument } from "@/components/invoices/invoice-document"
import { toDocumentProps } from "@/components/invoices/invoice-document-data"
import { InvoiceNotFound } from "@/components/invoices/invoice-not-found"
import { Button } from "@/components/ui/button"
import { getPublicInvoice } from "@/lib/mock-data"

export function PublicInvoiceView({ publicId }: { publicId: string }) {
  const invoice = getPublicInvoice(publicId)

  if (!invoice)
    return (
      <div className="mx-auto w-full max-w-md">
        <InvoiceNotFound
          title="Invoice not found"
          description="This link is invalid or the invoice is no longer available. Please check the link or ask the sender for a new one."
        />
      </div>
    )

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-4">
      <div className="flex justify-end print:hidden">
        <Button onClick={() => window.print()}>
          <DownloadIcon />
          Download PDF
        </Button>
      </div>
      <InvoiceDocument {...toDocumentProps(invoice)} />
    </div>
  )
}
