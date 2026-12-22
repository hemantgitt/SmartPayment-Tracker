"use client"

import {
  CheckCircle2Icon,
  EyeIcon,
  MoreHorizontalIcon,
  Trash2Icon,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import type { Invoice } from "@/lib/mock-data"

export function canMarkPaid(inv: Invoice) {
  return inv.status === "sent" || inv.status === "overdue"
}

export function InvoiceActions({
  invoice,
  onView,
  onMarkPaid,
  onDelete,
}: {
  invoice: Invoice
  onView: (i: Invoice) => void
  onMarkPaid: (i: Invoice) => void
  onDelete: (i: Invoice) => void
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={<Button variant="ghost" size="icon" className="size-8" />}
      >
        <MoreHorizontalIcon />
        <span className="sr-only">Actions for {invoice.id}</span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-40">
        <DropdownMenuItem onClick={() => onView(invoice)}>
          <EyeIcon />
          View
        </DropdownMenuItem>
        {canMarkPaid(invoice) && (
          <DropdownMenuItem onClick={() => onMarkPaid(invoice)}>
            <CheckCircle2Icon />
            Mark as paid
          </DropdownMenuItem>
        )}
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="destructive" onClick={() => onDelete(invoice)}>
          <Trash2Icon />
          Delete
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
