"use client"

import * as React from "react"
import Link from "next/link"
import { CircleCheckIcon, SearchIcon } from "lucide-react"
import { Bar, BarChart, Cell, LabelList, XAxis } from "recharts"

import { ClientAvatar } from "@/components/client-avatar"
import { Logo } from "@/components/logo"
import { NotificationsBell } from "@/components/notifications-bell"
import { LazySearchPalette } from "@/components/lazy-dialogs"
import { MobileAccountMenu } from "@/components/mobile-account-menu"
import { InvoiceStatusDot } from "@/components/invoice-status-badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { ChartContainer, type ChartConfig } from "@/components/ui/chart"
import { formatDate, formatINR } from "@/lib/format"
import { useData } from "@/components/data-provider"
import { getInvoiceLineItems } from "@/lib/data-helpers"
import type { InvoiceStatus } from "@/lib/types"
import { cn, titleCase } from "@/lib/utils"

const chartConfig = {
  collected: { label: "Collected", color: "var(--primary)" },
} satisfies ChartConfig

type Filter = "all" | "paid" | "sent" | "overdue"
const filters: { value: Filter; label: string; dot?: string }[] = [
  { value: "all", label: "All invoices" },
  { value: "paid", label: "Paid", dot: "bg-success" },
  { value: "sent", label: "Pending", dot: "bg-warning" },
  { value: "overdue", label: "Overdue", dot: "bg-destructive" },
]

function StatusCard({
  href,
  label,
  count,
  amount,
  tone,
  clearText,
}: {
  href: string
  label: string
  count: number
  amount: number
  tone: "warning" | "destructive"
  clearText?: string
}) {
  const clear = count === 0 && !!clearText
  return (
    <Link
      href={href}
      className="block rounded-2xl outline-none focus-visible:ring-3 focus-visible:ring-ring/50 active:opacity-80"
    >
      <Card className="h-full gap-2 [--card-spacing:--spacing(4)]">
        <CardContent className="flex flex-col gap-1.5">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <span
              className={cn(
                "size-2 rounded-full",
                clear ? "bg-success" : tone === "warning" ? "bg-warning" : "bg-destructive"
              )}
            />
            {label}
          </div>
          {clear ? (
            <p className="flex items-center gap-1.5 text-xl font-semibold text-success">
              <CircleCheckIcon className="size-5" />
              {clearText}
            </p>
          ) : (
            <p className="text-xl font-semibold tabular-nums">{formatINR(amount)}</p>
          )}
          <p className="text-xs text-muted-foreground tabular-nums">
            {count} {count === 1 ? "invoice" : "invoices"}
          </p>
        </CardContent>
      </Card>
    </Link>
  )
}

/** Short rupee label for the chart: 124580 -> ₹1.2L. */
function compactINR(n: number) {
  if (n >= 10_000_000) return `₹${+(n / 10_000_000).toFixed(1)}Cr`
  if (n >= 100_000) return `₹${+(n / 100_000).toFixed(1)}L`
  if (n >= 1_000) return `₹${+(n / 1_000).toFixed(1)}K`
  return `₹${n}`
}

/** Phone home screen, modelled on the reference design. Desktop keeps the one-screen dashboard. */
export function MobileHome() {
  const { invoices, today, getClientName, getDashboardStats, getMonthlyData } = useData()
  const s = getDashboardStats()
  const months = getMonthlyData()
  const [filter, setFilter] = React.useState<Filter>("all")
  const [searchOpen, setSearchOpen] = React.useState(false)

  const recent = invoices
    .filter((i) => i.status !== "draft")
    .filter((i) => filter === "all" || i.status === filter)
    .sort(
      (a, b) =>
        b.issueDate.localeCompare(a.issueDate) || b.id.localeCompare(a.id)
    )
    .slice(0, 4)

  return (
    <div className="flex flex-col gap-4 p-4 pb-6 md:hidden">
      <header className="sticky top-0 z-30 -mx-4 -mt-4 flex items-center justify-between border-b bg-background/90 px-4 pt-[calc(0.75rem+env(safe-area-inset-top))] pb-3 backdrop-blur">
        <h1>
          <Logo markClassName="size-9" textClassName="text-2xl" />
        </h1>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="icon"
            className="size-11 rounded-full bg-card"
            aria-label="Search"
            onClick={() => setSearchOpen(true)}
          >
            <SearchIcon />
          </Button>
          <LazySearchPalette open={searchOpen} onOpenChange={setSearchOpen} />
          <NotificationsBell className="size-11 rounded-full border bg-card" />
          <MobileAccountMenu className="size-11" />
        </div>
      </header>

      <Card className="gap-3 [--card-spacing:--spacing(4)]">
        <CardContent className="flex flex-col gap-3">
          <p className="text-sm text-muted-foreground">Total revenue · {today.slice(0, 4)}</p>
          <p className="text-4xl font-semibold tracking-tight tabular-nums">
            {formatINR(s.revenue.amount)}
          </p>
          <p className="flex items-center gap-1.5 text-sm font-medium text-success">
            <CircleCheckIcon className="size-4" />
            {s.revenue.count} paid invoices
          </p>
          <ChartContainer
            config={chartConfig}
            className="aspect-auto h-28 w-full"
          >
            <BarChart
              data={months}
              margin={{ top: 18, right: 0, left: 0, bottom: 0 }}
            >
              <XAxis
                dataKey="month"
                tickLine={false}
                axisLine={false}
                tickMargin={6}
              />
              <Bar
                dataKey="collected"
                radius={6}
                minPointSize={4}
                isAnimationActive={false}
              >
                {months.map((m, i) => (
                  <Cell
                    key={m.month + i}
                    fill={m.collected > 0 ? "var(--primary)" : "var(--muted-foreground)"}
                    fillOpacity={m.collected > 0 ? 1 : 0.2}
                  />
                ))}
                <LabelList
                  dataKey="collected"
                  position="top"
                  content={(props) => {
                    const { x, y, width, value, index } = props as {
                      x: number
                      y: number
                      width: number
                      value: number
                      index: number
                    }
                    if (index !== months.length - 1) return null
                    return (
                      <text
                        x={Number(x) + Number(width) / 2}
                        y={Number(y) - 6}
                        textAnchor="middle"
                        className="fill-foreground text-[11px] font-semibold"
                      >
                        {compactINR(Number(value))}
                      </text>
                    )
                  }}
                />
              </Bar>
            </BarChart>
          </ChartContainer>
        </CardContent>
      </Card>

      <div className="grid grid-cols-2 gap-3">
        <StatusCard
          href="/dashboard/invoices?status=sent"
          label="Pending"
          count={s.pending.count}
          amount={s.pending.amount}
          tone="warning"
        />
        <StatusCard
          href="/dashboard/invoices?status=overdue"
          label="Overdue"
          count={s.overdue.count}
          amount={s.overdue.amount}
          tone="destructive"
          clearText="All clear"
        />
      </div>

      <section className="flex flex-col gap-3" aria-label="Recent invoices">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">Recent invoices</h2>
          <Link
            href="/dashboard/invoices"
            className="text-sm text-muted-foreground"
          >
            View all
          </Link>
        </div>

        <div
          role="group"
          aria-label="Filter recent invoices"
          className="-mx-4 flex [scrollbar-width:none] gap-2 overflow-x-auto px-4 [&::-webkit-scrollbar]:hidden"
        >
          {filters.map((f) => (
            <Button
              key={f.value}
              type="button"
              size="sm"
              variant={filter === f.value ? "default" : "outline"}
              aria-pressed={filter === f.value}
              onClick={() => setFilter(f.value)}
              className={cn(
                "shrink-0 rounded-full bg-card",
                filter === f.value &&
                  "border-transparent bg-foreground text-background hover:bg-foreground/90"
              )}
            >
              {f.dot && <span className={cn("size-1.5 rounded-full", f.dot)} />}
              {f.label}
            </Button>
          ))}
        </div>

        <ul className="flex flex-col gap-3">
          {recent.map((inv) => (
            <li key={inv.id}>
              <Link
                href={`/dashboard/invoices/${inv.id}`}
                className="block rounded-2xl active:opacity-80"
              >
                <Card className="[--card-spacing:--spacing(3.5)]">
                  <CardContent className="flex items-center gap-3">
                    <ClientAvatar name={titleCase(getClientName(inv.clientId))} />
                    <div className="flex min-w-0 flex-1 flex-col gap-1">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="flex min-w-0 items-baseline gap-1.5">
                          <span className="truncate font-semibold">
                            {titleCase(getClientName(inv.clientId))}
                          </span>
                          <span className="shrink-0 text-xs text-muted-foreground">
                            #{inv.id.slice(-4)}
                          </span>
                        </span>
                        <span className="shrink-0 font-semibold tabular-nums">
                          {formatINR(inv.amount)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                        <span className="truncate">
                          {formatDate(inv.issueDate)} ·{" "}
                          {getInvoiceLineItems(inv).length}{" "}
                          {getInvoiceLineItems(inv).length === 1
                            ? "item"
                            : "items"}
                        </span>
                        <InvoiceStatusDot
                          status={inv.status as InvoiceStatus}
                        />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            </li>
          ))}
          {recent.length === 0 && (
            <li className="rounded-2xl border border-dashed py-8 text-center text-sm text-muted-foreground">
              No invoices here yet.
            </li>
          )}
        </ul>
      </section>
    </div>
  )
}
