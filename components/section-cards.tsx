"use client"

import {
  AlertTriangleIcon,
  ClockIcon,
  IndianRupeeIcon,
  UsersIcon,
} from "lucide-react"

import { Badge } from "@/components/ui/badge"
import {
  Card,
  CardAction,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { formatINR } from "@/lib/format"
import { getDashboardStats } from "@/lib/mock-data"

function getCards() {
  const s = getDashboardStats()
  return [
  {
    label: "Total Revenue",
    value: formatINR(s.revenue.amount),
    badge: `${s.revenue.count} paid`,
    icon: IndianRupeeIcon,
    note: "Collected from paid invoices",
  },
  {
    label: "Pending",
    value: formatINR(s.pending.amount),
    badge: `${s.pending.count} invoices`,
    icon: ClockIcon,
    note: "Awaiting payment, not yet due",
  },
  {
    label: "Overdue",
    value: formatINR(s.overdue.amount),
    badge: `${s.overdue.count} invoices`,
    icon: AlertTriangleIcon,
    note: "Past due date, follow up needed",
    destructive: true,
  },
  {
    label: "Clients",
    value: String(s.clients.total),
    badge: `${s.clients.billedRecently} billed since Oct`,
    icon: UsersIcon,
    note: "Active clients on record",
  },
  ]
}

export function SectionCards() {
  const cards = getCards()
  return (
    <div className="grid grid-cols-1 gap-4 px-4 *:data-[slot=card]:bg-linear-to-t *:data-[slot=card]:from-primary/5 *:data-[slot=card]:to-card *:data-[slot=card]:shadow-xs lg:px-6 @xl/main:grid-cols-2 @5xl/main:grid-cols-4 dark:*:data-[slot=card]:bg-card">
      {cards.map(({ label, value, badge, icon: Icon, note, destructive }) => (
        <Card key={label} className="@container/card">
          <CardHeader>
            <CardDescription>{label}</CardDescription>
            <CardTitle className="text-2xl font-semibold tabular-nums @[250px]/card:text-3xl">
              {value}
            </CardTitle>
            <CardAction>
              <Badge variant={destructive ? "destructive" : "outline"}>
                {badge}
              </Badge>
            </CardAction>
          </CardHeader>
          <CardFooter className="gap-2 text-sm text-muted-foreground">
            <Icon className="size-4 shrink-0" />
            {note}
          </CardFooter>
        </Card>
      ))}
    </div>
  )
}
