import { Badge } from "@/components/ui/badge"
import type { InvoiceStatus } from "@/lib/mock-data"

const config: Record<
  InvoiceStatus,
  { label: string; variant: "default" | "secondary" | "destructive" | "outline" }
> = {
  draft: { label: "Draft", variant: "outline" },
  sent: { label: "Sent", variant: "secondary" },
  paid: { label: "Paid", variant: "default" },
  overdue: { label: "Overdue", variant: "destructive" },
}

export const statusLabel = (s: InvoiceStatus) => config[s].label

export function InvoiceStatusBadge({ status }: { status: InvoiceStatus }) {
  const { label, variant } = config[status]
  return <Badge variant={variant}>{label}</Badge>
}
