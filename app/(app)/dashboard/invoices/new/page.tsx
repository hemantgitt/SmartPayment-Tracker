import type { Metadata } from "next"
import Link from "next/link"
import { ArrowLeftIcon } from "lucide-react"

import { InvoiceForm } from "@/components/invoices/invoice-form"
import { ViewportLock } from "@/components/viewport-lock"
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
      <div className="contents xl:hidden">
        <SiteHeader title="New invoice" showNewInvoice={false} backHref="/dashboard/invoices" hideSearch hideBell />
      </div>
      <ViewportLock className="mx-auto flex w-full max-w-[1400px] flex-1 flex-col gap-4 p-4 lg:px-6 lg:py-6">
        <div className="hidden items-center gap-3 md:flex">
          <Link
            href="/dashboard/invoices"
            className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
          >
            <ArrowLeftIcon className="size-4" /> Invoices
          </Link>
          <h1 className="hidden text-2xl font-semibold tracking-tight xl:block">New invoice</h1>
        </div>
        <InvoiceForm initialClientId={typeof client === "string" ? client : undefined} />
      </ViewportLock>
    </>
  )
}
