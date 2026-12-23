"use client"

import * as React from "react"
import { toast } from "sonner"

import { setInvoiceStatusAction } from "@/app/actions/invoices"
import { formatINR } from "@/lib/format"
import type { Invoice } from "@/lib/mock-data"

/** Marks an invoice paid in the database, with an Undo in the toast. */
export function useMarkPaid() {
  const [, startTransition] = React.useTransition()
  return React.useCallback(
    (inv: Invoice, after?: () => void) => {
      // "overdue" is only a display state; underneath the invoice was "sent".
      const before = inv.status === "overdue" ? "sent" : inv.status
      if (before === "paid" || before === "draft") return
      startTransition(async () => {
        const res = await setInvoiceStatusAction(inv.id, "paid")
        if (!res.ok) {
          toast.error(res.error)
          return
        }
        after?.()
        toast.success(`${inv.id} marked as paid`, {
          description: formatINR(inv.amount),
          action: {
            label: "Undo",
            onClick: () =>
              startTransition(async () => {
                const undo = await setInvoiceStatusAction(inv.id, before, null)
                if (!undo.ok) toast.error(undo.error)
              }),
          },
        })
      })
    },
    [startTransition]
  )
}
