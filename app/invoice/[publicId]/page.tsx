import type { Metadata } from "next"

import { PublicInvoiceView } from "@/components/invoices/public-invoice-view"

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
  return (
    <main className="min-h-svh bg-muted/40 p-4 sm:p-8 print:bg-white print:p-0">
      <PublicInvoiceView publicId={decodeURIComponent(publicId)} />
    </main>
  )
}
