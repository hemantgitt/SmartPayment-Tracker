import type { Metadata } from "next"

import { PublicInvoiceView } from "@/components/invoices/public-invoice-view"
import { db } from "@/lib/db"
import { invoiceInclude, toUiBusiness, toUiInvoice } from "@/lib/invoice-queries"

export const metadata: Metadata = {
  title: "Invoice",
  robots: { index: false, follow: false },
}

export default async function PublicInvoicePage({
  params,
}: {
  params: Promise<{ publicId: string }>
}) {
  const { publicId } = await params
  // Anyone with the link can open it (no login), but drafts haven't been sent, so they stay private.
  const row = await db.invoice.findUnique({
    where: { publicId: decodeURIComponent(publicId) },
    include: {
      ...invoiceInclude,
      client: { select: { id: true, name: true, email: true, phone: true, gstin: true, state: true } },
      user: { select: { name: true, email: true, phone: true, business: true } },
    },
  })
  const found = row && row.status !== "draft" ? row : null
  return (
    <main className="min-h-svh bg-muted/40 p-4 sm:p-8 print:bg-white print:p-0">
      <PublicInvoiceView
        invoice={found ? toUiInvoice(found) : null}
        client={found?.client}
        business={found ? toUiBusiness(found.user.business, found.user).business : null}
      />
    </main>
  )
}
