"use client"

import * as React from "react"
import Link from "next/link"
import { BellIcon, CircleCheckIcon, SearchIcon } from "lucide-react"
import { Bar, BarChart, Cell, XAxis } from "recharts"

import { ClientAvatar } from "@/components/client-avatar"
import { Logo } from "@/components/logo"
import { ThemeToggle } from "@/components/theme-toggle"
import { InvoiceStatusDot } from "@/components/invoice-status-badge"
import { Button, buttonVariants } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { ChartContainer, type ChartConfig } from "@/components/ui/chart"
import { formatDate, formatINR } from "@/lib/format"
import {
  getClientName,
  getDashboardStats,
  getInvoiceLineItems,
  getMonthlyData,
  invoices,
  type InvoiceStatus,
} from "@/lib/mock-data"
import { cn } from "@/lib/utils"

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

function Tile({
  href,
  label,
  count,
  amount,
  share,
  countClass,
  barClass,
}: {
  href: string
  label: string
  count: number
  amount: number
  share: number
  countClass: string
  barClass: string
}) {
  return (
    <Link
      href={href}
      className="block rounded-2xl outline-none focus-visible:ring-3 focus-visible:ring-ring/50 active:opacity-80"
    >
      <Card className="h-full gap-2 [--card-spacing:--spacing(4)]">
        <CardContent className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">{label}</span>
            <span className={cn("font-semibold tabular-nums", countClass)}>
              {count}
            </span>
          </div>
          <p className="text-xl font-semibold tabular-nums">
            {formatINR(amount)}
          </p>
          <div className="h-1 overflow-hidden rounded-full bg-muted">
            <div
              className={cn("h-full rounded-full", barClass)}
              style={{ width: `${Math.max(share, count ? 6 : 0)}%` }}
            />
          </div>
        </CardContent>
      </Card>
    </Link>
  )
}

/** Phone home screen, modelled on the reference design. Desktop keeps the one-screen dashboard. */
export function MobileHome() {
  const s = getDashboardStats()
  const months = getMonthlyData()
  const [filter, setFilter] = React.useState<Filter>("all")

  const outstanding = s.pending.amount + s.overdue.amount
  const billed = s.revenue.amount + outstanding || 1
  const share = (n: number) => Math.round((n / billed) * 100)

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
      <header className="flex items-center justify-between pt-[env(safe-area-inset-top)]">
        <h1>
          <Logo markClassName="size-9" textClassName="text-2xl" />
        </h1>
        <div className="flex gap-2">
          <ThemeToggle
            variant="outline"
            className="size-11 rounded-full bg-card"
          />
          <Link
            href="/dashboard/invoices"
            aria-label="Search invoices"
            className={buttonVariants({
              variant: "outline",
              size: "icon",
              className: "size-11 rounded-full bg-card",
            })}
          >
            <SearchIcon />
          </Link>
          <Link
            href="/dashboard/invoices?status=overdue"
            aria-label={
              s.overdue.count
                ? `${s.overdue.count} overdue invoices`
                : "No overdue invoices"
            }
            className={buttonVariants({
              variant: "outline",
              size: "icon",
              className: "relative size-11 rounded-full bg-card",
            })}
          >
            <BellIcon />
            {s.overdue.count > 0 && (
              <span className="absolute top-2.5 right-3 size-2 rounded-full bg-destructive ring-2 ring-card" />
            )}
          </Link>
        </div>
      </header>

      <Card className="gap-3 [--card-spacing:--spacing(4)]">
        <CardContent className="flex flex-col gap-3">
          <p className="text-sm text-muted-foreground">Total revenue · 2026</p>
          <p className="text-4xl font-semibold tracking-tight tabular-nums">
            {formatINR(s.revenue.amount)}
          </p>
          <p className="flex items-center gap-1.5 text-sm font-medium text-success">
            <CircleCheckIcon className="size-4" />
            {s.revenue.count} paid invoices
          </p>
          <ChartContainer
            config={chartConfig}
            className="aspect-auto h-24 w-full"
          >
            <BarChart
              data={months}
              margin={{ top: 4, right: 0, left: 0, bottom: 0 }}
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
                minPointSize={6}
                isAnimationActive={false}
              >
                {months.map((m, i) => (
                  <Cell
                    key={m.month}
                    fill={`var(--chart-${Math.min(5, Math.max(1, Math.ceil(((i + 1) / months.length) * 5)))})`}
                  />
                ))}
              </Bar>
            </BarChart>
          </ChartContainer>
        </CardContent>
      </Card>

      <div className="grid grid-cols-2 gap-3">
        <Tile
          href="/dashboard/invoices?status=unpaid"
          label="Total outstanding"
          count={s.pending.count + s.overdue.count}
          amount={outstanding}
          share={share(outstanding)}
          countClass="text-primary"
          barClass="bg-primary"
        />
        <Tile
          href="/dashboard/invoices?status=paid"
          label="Paid"
          count={s.revenue.count}
          amount={s.revenue.amount}
          share={share(s.revenue.amount)}
          countClass="text-success"
          barClass="bg-success"
        />
        <Tile
          href="/dashboard/invoices?status=sent"
          label="Pending"
          count={s.pending.count}
          amount={s.pending.amount}
          share={share(s.pending.amount)}
          countClass="text-warning"
          barClass="bg-warning"
        />
        <Tile
          href="/dashboard/invoices?status=overdue"
          label="Overdue"
          count={s.overdue.count}
          amount={s.overdue.amount}
          share={share(s.overdue.amount)}
          countClass="text-destructive"
          barClass="bg-destructive"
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
                    <ClientAvatar name={getClientName(inv.clientId)} />
                    <div className="flex min-w-0 flex-1 flex-col gap-1">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="flex min-w-0 items-baseline gap-1.5">
                          <span className="truncate font-semibold">
                            {getClientName(inv.clientId)}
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
