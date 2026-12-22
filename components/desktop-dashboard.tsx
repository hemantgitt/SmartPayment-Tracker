"use client"

import * as React from "react"
import Link from "next/link"
import { toast } from "sonner"
import {
  AlertTriangleIcon,
  ArrowUpRightIcon,
  CheckIcon,
  EyeIcon,
  EyeOffIcon,
  HandCoinsIcon,
  PlusIcon,
  SendIcon,
  TrendingUpIcon,
  UsersIcon,
  WalletIcon,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import { pageContainer } from "@/components/top-nav"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { formatINR, formatINRCompact } from "@/lib/format"
import {
  clients,
  currentUser,
  getClientName,
  getMonthlyData,
  getOverdueInvoices,
  invoices as allInvoices,
  MOCK_TODAY,
  updateInvoice,
  type Invoice,
} from "@/lib/mock-data"
import { cn } from "@/lib/utils"
import {
  card,
  Delta,
  dueText,
  getAttention,
  remindOnWhatsApp,
} from "@/components/dashboard/shared"
import { RevenueCard } from "@/components/dashboard/revenue-card"
import { RecentInvoicesCard } from "@/components/dashboard/recent-invoices-card"

/* ---------- Numbers come from lib/mock-data (same source as the other pages) ---------- */
const inr = formatINR

/** Signed month-over-month change, e.g. { text: "+8%", down: false }. */
function change(cur: number, prev: number) {
  if (!prev) return { text: cur ? "New" : "0%", down: false }
  const p = Math.round(((cur - prev) / prev) * 100)
  return { text: `${p > 0 ? "+" : ""}${p}%`, down: p < 0 }
}

type Range = "month" | "quarter" | "year"
const ranges: { value: Range; label: string; from: string; months: number }[] = [
  { value: "month", label: "This month", from: "2026-12-01", months: 1 },
  { value: "quarter", label: "Last 3 months", from: "2026-10-01", months: 3 },
  { value: "year", label: "This year", from: "2026-01-01", months: 12 },
]

function greeting(hour: number) {
  if (hour < 12) return "Good morning"
  if (hour < 17) return "Good afternoon"
  return "Good evening"
}

type Filter = "all" | "paid" | "sent" | "overdue"

/* ---------- Small building blocks ---------- */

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

/* ---------- Needs attention ---------- */
function NeedsAttention({
  items,
  onMarkPaid,
}: {
  items: Invoice[]
  onMarkPaid: (inv: Invoice) => void
}) {
  if (items.length === 0) return null
  return (
    <section
      id="needs-attention"
      aria-label="Needs attention"
      className={cn(card, "scroll-mt-24")}
    >
      <div className="flex items-center gap-3 text-base font-medium">
        <IconBubble icon={AlertTriangleIcon} />
        Needs attention
        <span className="text-sm font-normal text-muted-foreground">
          {items.length} {items.length === 1 ? "invoice" : "invoices"}
        </span>
      </div>
      <ul className="mt-3 divide-y">
        {items.map((inv) => {
          const late = inv.status === "overdue"
          return (
            <li
              key={inv.id}
              className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3"
            >
              <Link
                href={`/dashboard/invoices/${inv.id}`}
                className="min-w-0 flex-1"
              >
                <span className="block truncate font-medium">
                  {getClientName(inv.clientId)}
                </span>
                <span className="text-xs text-muted-foreground tabular-nums">
                  {inv.id} ·{" "}
                  <span className={late ? "text-destructive" : undefined}>
                    {dueText(inv)}
                  </span>
                </span>
              </Link>
              <span className="font-semibold tabular-nums">
                {formatINR(inv.amount)}
              </span>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => remindOnWhatsApp(inv)}
                >
                  <SendIcon /> Remind on WhatsApp
                </Button>
                <Button size="sm" onClick={() => onMarkPaid(inv)}>
                  <CheckIcon /> Mark paid
                </Button>
              </div>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

/* ---------- Page ---------- */
export function DesktopDashboard() {
  const [hidden, setHidden] = React.useState(false)
  const [, setVersion] = React.useState(0) // re-render after mutating the mock data

  const [range, setRange] = React.useState<Range>("year")
  const [hello, setHello] = React.useState("Hello") // real clock only after mount (no SSR mismatch)
  React.useEffect(() => setHello(greeting(new Date().getHours())), [])
  const late = getOverdueInvoices() // live line is range-independent, like the bell
  // Needs attention ignores the date range, like the live line above.
  const attention = getAttention(allInvoices)
  const markPaid = (inv: Invoice) => {
    const before = inv.status
    const beforePaid = inv.paidDate
    updateInvoice(inv.id, { status: "paid", paidDate: MOCK_TODAY })
    setVersion((v) => v + 1)
    toast.success(`${inv.id} marked as paid`, {
      action: {
        label: "Undo",
        onClick: () => {
          updateInvoice(inv.id, { status: before, paidDate: beforePaid })
          setVersion((v) => v + 1)
        },
      },
    })
  }
  const sendReminder = () => {
    const first = attention[0]
    if (!first) return toast("Nothing to remind: no overdue or upcoming invoices")
    document
      .getElementById("needs-attention")
      ?.scrollIntoView({ behavior: "smooth", block: "start" })
    remindOnWhatsApp(first)
  }
  const r = ranges.find((x) => x.value === range)!

  // Everything on the dashboard reads from the invoices issued inside the range.
  const invoices = allInvoices.filter(
    (i) => i.issueDate >= r.from && i.issueDate <= MOCK_TODAY
  )
  const tot = (st: Filter) => {
    const l = invoices.filter((i) => i.status === st)
    return { amount: l.reduce((t, i) => t + i.amount, 0), count: l.length }
  }
  const s = {
    revenue: tot("paid"),
    pending: tot("sent"),
    overdue: tot("overdue"),
    clients: {
      total: clients.length,
      billedRecently: new Set(invoices.map((i) => i.clientId)).size,
    },
  }
  const months = getMonthlyData().slice(-r.months)
  const last = months[months.length - 1]
  const prev = months[months.length - 2] ?? { collected: 0 }
  const outstanding = s.pending.amount + s.overdue.amount
  const billed = s.revenue.amount + outstanding
  const share = (n: number) => (billed ? Math.round((n / billed) * 100) : 0)
  const collectedChange = change(last.collected, prev.collected)

  return (
    <div className={cn(pageContainer, "flex flex-col gap-5 py-6 pb-10 max-md:hidden")}>
      {/* Title row */}
      <div className="flex items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight">
            {hello}, {currentUser.name.split(" ")[0]}
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {late.length === 0
              ? "No invoices overdue"
              : `${late.length} ${late.length === 1 ? "invoice" : "invoices"} overdue · ${inr(late.reduce((t, i) => t + i.amount, 0))}`}
          </p>
        </div>
        <Select value={range} onValueChange={(v) => v && setRange(v as Range)}>
          <SelectTrigger className="w-40" aria-label="Date range">
            <SelectValue>{r.label}</SelectValue>
          </SelectTrigger>
          <SelectContent align="end">
            {ranges.map((x) => (
              <SelectItem key={x.value} value={x.value}>
                {x.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <NeedsAttention items={attention} onMarkPaid={markPaid} />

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
              <button
                type="button"
                onClick={sendReminder}
                className="flex h-12 items-center justify-center gap-3 rounded-full bg-muted/70 text-base"
              >
                <SendIcon className="size-4" /> Send Reminder
              </button>
              <Link
                href="/dashboard/clients"
                className="flex h-12 items-center justify-center gap-3 rounded-full bg-muted/70 text-base"
              >
                <UsersIcon className="size-4" /> Add Client
              </Link>
            </div>
          </section>

          <RevenueCard />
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

          <RecentInvoicesCard
            invoices={invoices}
            onMarkPaid={markPaid}
            className="col-span-2"
          />
        </div>
      </div>
    </div>
  )
}
