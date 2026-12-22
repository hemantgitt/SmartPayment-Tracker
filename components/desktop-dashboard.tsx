"use client"

import * as React from "react"
import Link from "next/link"
import {
  AlertTriangleIcon,
  ArrowDownRightIcon,
  ArrowUpRightIcon,
  ChevronDownIcon,
  ChevronRightIcon,
  EyeIcon,
  EyeOffIcon,
  HandCoinsIcon,
  PlusIcon,
  SendIcon,
  TrendingUpIcon,
  UsersIcon,
  WalletIcon,
} from "lucide-react"
import { Bar, BarChart, CartesianGrid, Cell, XAxis, YAxis } from "recharts"

import { InvoiceStatusBadge } from "@/components/invoice-status-badge"
import { ChartContainer, type ChartConfig } from "@/components/ui/chart"
import { formatDate, formatINR, formatINRCompact } from "@/lib/format"
import {
  clients,
  getClientName,
  getDashboardStats,
  getMonthlyData,
  invoices,
} from "@/lib/mock-data"
import { cn } from "@/lib/utils"

/* ---------- Numbers come from lib/mock-data (same source as the other pages) ---------- */
const inr = formatINR

/** Signed month-over-month change, e.g. { text: "+8%", down: false }. */
function change(cur: number, prev: number) {
  if (!prev) return { text: cur ? "New" : "0%", down: false }
  const p = Math.round(((cur - prev) / prev) * 100)
  return { text: `${p > 0 ? "+" : ""}${p}%`, down: p < 0 }
}

type Filter = "all" | "paid" | "sent" | "overdue"
// Same chips as the phone Home screen.
const tabs: { value: Filter; label: string }[] = [
  { value: "all", label: "All invoices" },
  { value: "paid", label: "Paid" },
  { value: "sent", label: "Pending" },
  { value: "overdue", label: "Overdue" },
]

const chartConfig = {
  value: { label: "Collected", color: "var(--primary)" },
} satisfies ChartConfig

/* ---------- Small building blocks ---------- */
const card = "rounded-3xl bg-card p-5 shadow-sm ring-1 ring-foreground/5"

function IconBubble({
  icon: Icon,
  className,
}: {
  icon: React.ComponentType<{ className?: string }>
  className?: string
}) {
  return (
    <span
      className={cn(
        "flex size-9 shrink-0 items-center justify-center rounded-full bg-muted",
        className
      )}
    >
      <Icon className="size-4" />
    </span>
  )
}

function Delta({
  value,
  label,
  down,
}: {
  value: string
  label: string
  down?: boolean
}) {
  const Icon = down ? ArrowDownRightIcon : ArrowUpRightIcon
  return (
    <span className="inline-flex items-center gap-2 rounded-full bg-muted/70 py-1 pr-3 pl-1 text-sm">
      <span
        className={cn(
          "flex size-5 items-center justify-center rounded-full text-white",
          down ? "bg-destructive" : "bg-primary"
        )}
      >
        <Icon className="size-3.5" />
      </span>
      <span
        className={cn(
          "font-medium",
          down ? "text-destructive" : "text-primary"
        )}
      >
        {value}
      </span>
      <span className="text-muted-foreground">{label}</span>
    </span>
  )
}

function Pill({
  children,
  className,
}: {
  children: React.ReactNode
  className?: string
}) {
  return (
    <button
      type="button"
      className={cn(
        "inline-flex items-center gap-2 rounded-full bg-muted/70 px-4 py-2 text-sm font-medium",
        className
      )}
    >
      {children}
      <ChevronDownIcon className="size-4" />
    </button>
  )
}

function Stat({
  icon,
  label,
  value,
  delta,
  deltaLabel,
  down,
}: {
  icon: React.ComponentType<{ className?: string }>
  label: string
  value: string
  delta: string
  deltaLabel: string
  down?: boolean
}) {
  return (
    <section className={cn(card, "flex flex-col")}>
      <div className="flex items-center gap-3 text-base font-medium">
        <IconBubble icon={icon} />
        {label}
      </div>
      <p className="mt-4 text-3xl font-medium tracking-tight tabular-nums">
        {value}
      </p>
      <div className="mt-4">
        <Delta value={delta} label={deltaLabel} down={down} />
      </div>
    </section>
  )
}

/* ---------- Page ---------- */
export function DesktopDashboard() {
  const [tab, setTab] = React.useState<Filter>("all")
  const [hidden, setHidden] = React.useState(false)

  const s = getDashboardStats()
  const months = getMonthlyData()
  const last = months[months.length - 1]
  const prev = months[months.length - 2]
  const outstanding = s.pending.amount + s.overdue.amount
  const billed = s.revenue.amount + outstanding
  const share = (n: number) => (billed ? Math.round((n / billed) * 100) : 0)
  const collectedChange = change(last.collected, prev.collected)
  const earning = months.map((m) => ({ month: m.month, value: m.collected }))
  const peak = earning.reduce(
    (m, d, i) => (d.value > earning[m].value ? i : m),
    0
  )
  const recent = invoices
    .filter((i) => i.status !== "draft")
    .filter((i) => tab === "all" || i.status === tab)
    .sort(
      (a, b) =>
        b.issueDate.localeCompare(a.issueDate) || b.id.localeCompare(a.id)
    )
    .slice(0, 5)

  return (
    <div className="flex flex-col gap-5 p-4 pb-10 max-md:hidden lg:px-6">
      {/* Title row */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold tracking-tight">
            Financial Overview
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Real-time financial insights to help you make informed decisions
          </p>
        </div>
        {/* Hidden for now (Live Update + This Month):
        <div className="flex items-center gap-4">
          <span className="flex items-center gap-2 text-sm">
            <RadioIcon className="size-4 text-primary" /> Live Update
          </span>
          <button
            type="button"
            className="inline-flex items-center gap-2 rounded-full bg-card px-4 py-2 text-sm font-medium shadow-sm ring-1 ring-foreground/5"
          >
            <CalendarIcon className="size-4" /> This Month{" "}
            <ChevronDownIcon className="size-4" />
          </button>
        </div>
        */}
      </div>

      {/* Main grid */}
      <div className="grid gap-4 @4xl/main:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)]">
        {/* LEFT: Total Balance + Earning Overview */}
        <div className="flex flex-col gap-4">
          <section className={cn(card, "relative")}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3 text-base font-medium">
                <IconBubble icon={WalletIcon} />
                Total outstanding
              </div>
              {/* <Pill>₹ INR</Pill> */}
            </div>
            <div className="mt-5 flex items-center gap-4">
              <p className="text-4xl font-medium tracking-tight tabular-nums">
                {hidden ? "₹ ••••••" : inr(outstanding)}
              </p>
              <button
                type="button"
                aria-label={hidden ? "Show balance" : "Hide balance"}
                onClick={() => setHidden((h) => !h)}
                className="flex size-8 items-center justify-center rounded-full bg-muted/70"
              >
                {hidden ? (
                  <EyeOffIcon className="size-4" />
                ) : (
                  <EyeIcon className="size-4" />
                )}
              </button>
            </div>
            <div className="mt-4 flex items-end justify-between">
              <Delta value={inr(s.overdue.amount)} label="overdue" down />
              {/* decorative mini bars */}
              <div aria-hidden className="flex items-end gap-1.5">
                {[2, 3, 2, 4, 3, 6, 5, 8, 7, 10].map((h, i) => (
                  <span
                    key={i}
                    className={cn(
                      "w-3.5 rounded-sm",
                      i > 6 ? "bg-primary/70" : "bg-primary/15"
                    )}
                    style={{ height: h * 4 }}
                  />
                ))}
              </div>
            </div>
            <div className="mt-5 grid grid-cols-3 gap-3">
              <Link
                href="/dashboard/invoices/new"
                className="flex h-12 items-center justify-center gap-3 rounded-full bg-zinc-900 text-base text-white dark:bg-white dark:text-zinc-900"
              >
                <PlusIcon className="size-4" /> New Invoice
              </Link>
              <Link
                href="/dashboard/invoices?status=overdue"
                className="flex h-12 items-center justify-center gap-3 rounded-full bg-muted/70 text-base"
              >
                <SendIcon className="size-4" /> Send Reminder
              </Link>
              <Link
                href="/dashboard/clients"
                className="flex h-12 items-center justify-center gap-3 rounded-full bg-muted/70 text-base"
              >
                <UsersIcon className="size-4" /> Add Client
              </Link>
            </div>
          </section>

          <section className={cn(card, "flex flex-1 flex-col")}>
            <div className="flex items-start justify-between">
              <h3 className="text-base font-medium">Total revenue · 2026</h3>
              {/* <Pill>This Year</Pill> */}
            </div>
            <div className="mt-2 flex items-center gap-3">
              <p className="text-4xl font-medium tracking-tight tabular-nums">
                {inr(s.revenue.amount)}
              </p>
              <Delta
                value={collectedChange.text}
                label="vs Last Month"
                down={collectedChange.down}
              />
            </div>
            <ChartContainer
              config={chartConfig}
              className="mt-4 aspect-auto h-60 w-full flex-1"
            >
              <BarChart data={earning} margin={{ left: 0, right: 0, top: 22 }}>
                <CartesianGrid vertical={false} strokeDasharray="4 4" />
                <XAxis dataKey="month" tickLine={false} axisLine={false} />
                <YAxis
                  tickLine={false}
                  axisLine={false}
                  width={56}
                  tickFormatter={formatINRCompact}
                />
                <Bar
                  dataKey="value"
                  isAnimationActive={false}
                  label={({ x, y, width, index }) =>
                    index === peak ? (
                      <text
                        x={Number(x) + Number(width) / 2}
                        y={Number(y) - 6}
                        textAnchor="middle"
                        className="fill-primary text-sm"
                      >
                        {formatINRCompact(earning[peak].value)}
                      </text>
                    ) : (
                      <g />
                    )
                  }
                >
                  {earning.map((_, i) => (
                    <Cell
                      key={i}
                      fill="var(--primary)"
                      fillOpacity={i === peak ? 0.9 : 0.08}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ChartContainer>
          </section>
        </div>

        {/* RIGHT: stats, net profit, report, goals */}
        <div className="grid grid-cols-2 [grid-template-rows:auto_auto_1fr] gap-4">
          <Stat
            icon={HandCoinsIcon}
            label="Paid"
            value={inr(s.revenue.amount)}
            delta={collectedChange.text}
            deltaLabel="vs Last Month"
            down={collectedChange.down}
          />
          <Stat
            icon={AlertTriangleIcon}
            label="Overdue"
            value={inr(s.overdue.amount)}
            delta={`${s.overdue.count} ${s.overdue.count === 1 ? "invoice" : "invoices"}`}
            deltaLabel="need follow-up"
            down
          />

          <section className={card}>
            <div className="flex items-center gap-3 text-base font-medium">
              <IconBubble icon={TrendingUpIcon} />
              Pending
            </div>
            <p className="mt-4 text-3xl font-medium tracking-tight tabular-nums">
              {inr(s.pending.amount)}
            </p>
            <div className="mt-4">
              <Delta
                value={`${s.pending.count} ${s.pending.count === 1 ? "invoice" : "invoices"}`}
                label="awaiting payment"
              />
            </div>
            <div className="mt-6">
              <div
                className="grid gap-0.5 text-center text-sm text-muted-foreground"
                style={{
                  gridTemplateColumns: `${Math.max(share(s.revenue.amount), 8)}fr ${Math.max(share(s.pending.amount), 8)}fr ${Math.max(share(s.overdue.amount), 8)}fr`,
                }}
              >
                <span>{share(s.revenue.amount)}%</span>
                <span>
                  <span className="rounded-full bg-primary px-3 py-1 text-xs text-primary-foreground">
                    {formatINRCompact(s.pending.amount)}
                  </span>
                </span>
                <span>{share(s.overdue.amount)}%</span>
              </div>
              <div
                className="mt-2 grid h-1.5 gap-0.5"
                style={{
                  gridTemplateColumns: `${Math.max(share(s.revenue.amount), 8)}fr ${Math.max(share(s.pending.amount), 8)}fr ${Math.max(share(s.overdue.amount), 8)}fr`,
                }}
              >
                <span className="rounded-full bg-success" />
                <span className="rounded-full bg-primary" />
                <span className="rounded-full bg-destructive" />
              </div>
              <div className="mt-3 flex justify-between text-sm text-muted-foreground">
                {[
                  ["Paid", "bg-success"],
                  ["Pending", "bg-primary"],
                  ["Overdue", "bg-destructive"],
                ].map(([l, c]) => (
                  <span key={l} className="flex items-center gap-2">
                    <span className={cn("size-2 rounded-full", c)} /> {l}
                  </span>
                ))}
              </div>
            </div>
          </section>

          {/* Clients (gradient) */}
          <Link
            href="/dashboard/clients"
            className="group relative flex min-h-52 flex-col justify-between overflow-hidden rounded-3xl bg-linear-to-br from-primary via-primary to-violet-700 p-5 text-white"
          >
            <div
              aria-hidden
              className="absolute -top-16 -right-16 size-56 rounded-full border border-white/15"
            />
            <div
              aria-hidden
              className="absolute -top-8 -right-8 size-40 rounded-full border border-white/20"
            />
            <div
              aria-hidden
              className="absolute top-2 right-2 size-24 rounded-full bg-white/10"
            />
            <div className="relative flex items-center justify-between">
              <h3 className="flex items-center gap-3 text-base font-medium">
                <span className="flex size-9 items-center justify-center rounded-full bg-white/20">
                  <UsersIcon className="size-4" />
                </span>
                Clients
              </h3>
              <ArrowUpRightIcon className="size-5 opacity-70 transition group-hover:opacity-100" />
            </div>
            <div className="relative">
              <p className="text-5xl font-semibold tracking-tight tabular-nums">
                {s.clients.total}
              </p>
              <p className="mt-1 text-sm text-white/80">
                {s.clients.billedRecently} billed since Oct
              </p>
              <div className="mt-4 flex items-center">
                {clients.slice(0, 5).map((c, i) => (
                  <span
                    key={c.id}
                    title={c.name}
                    className={cn(
                      "flex size-8 items-center justify-center rounded-full bg-white text-xs font-semibold text-primary ring-2 ring-primary",
                      i > 0 && "-ml-2"
                    )}
                  >
                    {c.name[0]}
                  </span>
                ))}
                {clients.length > 5 && (
                  <span className="-ml-2 flex size-8 items-center justify-center rounded-full bg-white/25 text-xs font-medium ring-2 ring-primary">
                    +{clients.length - 5}
                  </span>
                )}
              </div>
            </div>
          </Link>

          {/* Recent invoices, filtered by the chips (same as the phone Home) */}
          <section className={cn(card, "col-span-2")}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="text-base font-medium">Recent invoices</h3>
              <div
                className="flex items-center gap-2"
                role="tablist"
                aria-label="Filter recent invoices"
              >
                {tabs.map((t) => (
                  <button
                    key={t.value}
                    type="button"
                    role="tab"
                    aria-selected={tab === t.value}
                    onClick={() => setTab(t.value)}
                    className={cn(
                      "h-9 rounded-full px-4 text-sm transition-colors",
                      tab === t.value
                        ? "bg-zinc-900 text-white dark:bg-white dark:text-zinc-900"
                        : "bg-card text-muted-foreground ring-1 ring-foreground/5 hover:text-foreground"
                    )}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>
            <ul className="mt-4 divide-y">
              {recent.length === 0 && (
                <li className="py-6 text-center text-sm text-muted-foreground">
                  No invoices here.
                </li>
              )}
              {recent.map((inv) => (
                <li key={inv.id}>
                  <Link
                    href={`/dashboard/invoices/${inv.id}`}
                    className="grid grid-cols-[1fr_auto_auto] items-center gap-4 py-3 transition-colors hover:bg-muted/40"
                  >
                    <span className="min-w-0">
                      <span className="block truncate font-medium">
                        {getClientName(inv.clientId)}
                      </span>
                      <span className="text-xs text-muted-foreground tabular-nums">
                        {inv.id} · {formatDate(inv.issueDate)}
                      </span>
                    </span>
                    <span className="font-semibold tabular-nums">
                      {inr(inv.amount)}
                    </span>
                    <InvoiceStatusBadge status={inv.status} />
                  </Link>
                </li>
              ))}
            </ul>
            <Link
              href={
                tab === "all"
                  ? "/dashboard/invoices"
                  : `/dashboard/invoices?status=${tab}`
              }
              className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-primary"
            >
              View all <ChevronRightIcon className="size-4" />
            </Link>
          </section>
        </div>
      </div>
    </div>
  )
}
