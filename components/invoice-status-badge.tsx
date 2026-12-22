import { Badge } from "@/components/ui/badge"
import type { InvoiceStatus } from "@/lib/mock-data"

const config: Record<
  InvoiceStatus,
  {
    label: string
    variant: "default" | "secondary" | "destructive" | "outline"
    className?: string
  }
> = {
  draft: {
    label: "Draft",
    variant: "outline",
    className: "text-muted-foreground",
  },
  sent: {
    label: "Pending",
    variant: "secondary",
    className: "bg-warning/10 text-warning",
  },
  paid: {
    label: "Paid",
    variant: "secondary",
    className: "bg-success/10 text-success",
  },
  overdue: { label: "Overdue", variant: "destructive" },
}

export const statusLabel = (s: InvoiceStatus) => config[s].label

export function InvoiceStatusBadge({ status }: { status: InvoiceStatus }) {
  const { label, variant, className } = config[status]
  return (
    <Badge variant={variant} className={className}>
      {label}
    </Badge>
  )
}

const dotColor: Record<InvoiceStatus, string> = {
  draft: "bg-muted-foreground",
  sent: "bg-warning",
  paid: "bg-success",
  overdue: "bg-destructive",
}
const dotText: Record<InvoiceStatus, string> = {
  draft: "text-muted-foreground",
  sent: "text-warning",
  paid: "text-success",
  overdue: "text-destructive",
}

/** Compact "• Paid" status for list rows. */
export function InvoiceStatusDot({ status }: { status: InvoiceStatus }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 text-xs font-medium ${dotText[status]}`}
    >
      <span className={`size-1.5 rounded-full ${dotColor[status]}`} />
      {config[status].label}
    </span>
  )
}

const pillBg: Record<InvoiceStatus, string> = {
  draft: "bg-muted",
  sent: "bg-warning/10",
  paid: "bg-success/10",
  overdue: "bg-destructive/10",
}

/** Soft pill with a leading dot, for list rows. */
export function InvoiceStatusPill({ status }: { status: InvoiceStatus }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${pillBg[status]} ${dotText[status]}`}
    >
      <span className={`size-1.5 rounded-full ${dotColor[status]}`} />
      {config[status].label}
    </span>
  )
}
