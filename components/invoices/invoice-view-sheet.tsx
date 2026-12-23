"use client"

import Link from "next/link"
import { CheckCircle2Icon, ExternalLinkIcon } from "lucide-react"

import { InvoiceStatusBadge } from "@/components/invoice-status-badge"
import { canMarkPaid } from "@/components/invoices/invoice-actions"
import { Button, buttonVariants } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import {
  ResponsiveSheet,
  ResponsiveSheetDescription,
  ResponsiveSheetFooter,
  ResponsiveSheetHeader,
  ResponsiveSheetTitle,
} from "@/components/responsive-sheet"
import { formatDate, formatINR } from "@/lib/format"
import { useData } from "@/components/data-provider"
import type { Invoice } from "@/lib/types"

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 text-sm">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="text-right font-medium">{children}</dd>
    </div>
  )
}

export function InvoiceViewSheet({
  invoice,
  onClose,
  onMarkPaid,
}: {
  invoice: Invoice | null
  onClose: () => void
  onMarkPaid: (i: Invoice) => void
}) {
  const { getClient } = useData()
  const client = invoice && getClient(invoice.clientId)

  return (
    <ResponsiveSheet open={!!invoice} onOpenChange={(o) => !o && onClose()}>
        {invoice && (
          <>
            <ResponsiveSheetHeader>
              <ResponsiveSheetTitle>{client?.name ?? "Unknown client"}</ResponsiveSheetTitle>
              <ResponsiveSheetDescription>{invoice.id}</ResponsiveSheetDescription>
            </ResponsiveSheetHeader>
            <div className="flex flex-col gap-4 px-4">
              <div className="flex items-end justify-between">
                <span className="text-3xl font-semibold tabular-nums">
                  {formatINR(invoice.amount)}
                </span>
                <InvoiceStatusBadge status={invoice.status} />
              </div>
              <Separator />
              <dl className="flex flex-col gap-3">
                <Row label="Client">{client?.name ?? "Unknown client"}</Row>
                <Row label="Email">{client?.email ?? "—"}</Row>
                <Row label="GSTIN">
                  <span className="font-mono text-xs">{client?.gstin || "Unregistered"}</span>
                </Row>
                <Row label="Issue date">{formatDate(invoice.issueDate)}</Row>
                <Row label="Due date">{formatDate(invoice.dueDate)}</Row>
              </dl>
            </div>
            <ResponsiveSheetFooter>
              {canMarkPaid(invoice) && (
                <Button onClick={() => onMarkPaid(invoice)}>
                  <CheckCircle2Icon />
                  Mark as paid
                </Button>
              )}
              <Link
                href={`/dashboard/invoices/${invoice.id}`}
                className={buttonVariants({ variant: "outline" })}
              >
                <ExternalLinkIcon />
                Open full invoice
              </Link>
              <Button variant="ghost" onClick={onClose}>
                Close
              </Button>
            </ResponsiveSheetFooter>
          </>
        )}
    </ResponsiveSheet>
  )
}
