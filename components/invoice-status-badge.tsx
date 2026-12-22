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
    label: "Sent",
    variant: "secondary",
    className: "bg-info/10 text-info",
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
