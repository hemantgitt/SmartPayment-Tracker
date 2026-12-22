"use client"

import Link from "next/link"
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
      tone: "text-success",
      note: "Collected from paid invoices",
    },
    {
      label: "Pending",
      value: formatINR(s.pending.amount),
      badge: `${s.pending.count} ${s.pending.count === 1 ? "invoice" : "invoices"}`,
      icon: ClockIcon,
      tone: "text-warning",
      note: "Awaiting payment, not yet due",
    },
    {
      label: "Overdue",
      value: formatINR(s.overdue.amount),
      badge: `${s.overdue.count} ${s.overdue.count === 1 ? "invoice" : "invoices"}`,
      icon: AlertTriangleIcon,
      tone: "text-destructive",
      note: "Past due date, follow up needed",
      destructive: true,
    },
    {
      label: "Clients",
      value: String(s.clients.total),
      badge: `${s.clients.billedRecently} billed since Oct`,
      icon: UsersIcon,
      tone: "text-primary",
      note: "Active clients on record",
    },
  ]
}

/** Phones: one "to collect" summary, then Revenue and Clients side by side. */
function MobileSummary() {
  const s = getDashboardStats()
  const toCollect = s.pending.amount + s.overdue.amount
  const tile =
    "block rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-ring/50 active:opacity-80"
  return (
    <div className="flex flex-col gap-3 px-4 md:hidden">
      <Link href="/dashboard/invoices?status=unpaid" className={tile}>
        <Card className="[--card-spacing:--spacing(4)]">
          <CardHeader className="gap-0.5">
            <CardDescription>To collect</CardDescription>
            <CardTitle className="text-2xl font-semibold tabular-nums">
              {formatINR(toCollect)}
            </CardTitle>
            <p className="text-sm tabular-nums">
              <span className="font-medium text-destructive">
                {formatINR(s.overdue.amount)} overdue
              </span>
              <span className="text-muted-foreground">
                {" · "}
                {s.pending.count + s.overdue.count} {s.pending.count + s.overdue.count === 1 ? "invoice" : "invoices"}
              </span>
            </p>
          </CardHeader>
        </Card>
      </Link>
      <div className="grid grid-cols-2 gap-3">
        <Link href="/dashboard/invoices?status=paid" className={tile}>
          <Card className="h-full [--card-spacing:--spacing(3)]">
            <CardHeader className="gap-0.5">
              <CardDescription>Revenue</CardDescription>
              <CardTitle className="text-lg font-semibold tabular-nums">
                {formatINR(s.revenue.amount)}
              </CardTitle>
              <p className="text-xs text-muted-foreground">
                {s.revenue.count} paid
              </p>
            </CardHeader>
          </Card>
        </Link>
        <Link href="/dashboard/clients" className={tile}>
          <Card className="h-full [--card-spacing:--spacing(3)]">
            <CardHeader className="gap-0.5">
              <CardDescription>Clients</CardDescription>
              <CardTitle className="text-lg font-semibold tabular-nums">
                {s.clients.total}
              </CardTitle>
              <p className="text-xs text-muted-foreground">
                {s.clients.billedRecently} billed since Oct
              </p>
            </CardHeader>
          </Card>
        </Link>
      </div>
    </div>
  )
}

export function SectionCards() {
  const cards = getCards()
  return (
    <>
      <MobileSummary />
      <div className="grid grid-cols-1 gap-4 px-4 *:data-[slot=card]:bg-linear-to-t *:data-[slot=card]:from-primary/5 *:data-[slot=card]:to-card *:data-[slot=card]:shadow-xs max-md:hidden lg:px-6 @xl/main:grid-cols-2 @5xl/main:grid-cols-4 dark:*:data-[slot=card]:bg-card">
        {cards.map(
          ({ label, value, badge, icon: Icon, note, destructive, tone }) => (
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
                <Icon className={`size-4 shrink-0 ${tone}`} />
                {note}
              </CardFooter>
            </Card>
          )
        )}
      </div>
    </>
  )
}
