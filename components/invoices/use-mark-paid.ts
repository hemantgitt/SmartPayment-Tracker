"use client"

import * as React from "react"
import { toast } from "sonner"

import { setInvoiceStatusAction } from "@/app/actions/invoices"
import { formatINR } from "@/lib/format"
import { useData } from "@/components/data-provider"
import { invoiceLabel } from "@/lib/invoice-label"
import type { Invoice } from "@/lib/types"

/** Marks an invoice paid in the database, with an Undo in the toast. */
export function useMarkPaid() {
  const [, startTransition] = React.useTransition()
  const { getClientName } = useData()
  return React.useCallback(
    (inv: Invoice, after?: () => void) => {
      // "overdue" is only a display state; underneath the invoice was "sent".
      const label = invoiceLabel(getClientName(inv.clientId), inv.id)
      const before = inv.status === "overdue" ? "sent" : inv.status
      if (before === "paid" || before === "draft") return
      startTransition(async () => {
        const tid = toast.loading(`Marking ${label} as paid…`)
        const res = await setInvoiceStatusAction(inv.id, "paid")
        if (!res.ok) {
          toast.error(res.error, { id: tid })
          return
        }
        after?.()
        toast.success(`${label} marked as paid`, {
          id: tid,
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
    [startTransition, getClientName]
  )
}
