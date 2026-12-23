"use client"

import * as React from "react"
import Link from "next/link"
import { toast } from "sonner"
import {
  AlertTriangleIcon,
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
import { useData } from "@/components/data-provider"
import { useMarkPaid } from "@/components/invoices/use-mark-paid"
import type { Invoice } from "@/lib/types"
import { useUser } from "@/components/user-provider"
import { cn, titleCase } from "@/lib/utils"
import {
  card,
  Delta,
  dueText,
  getAttention,
  remindOnWhatsApp,
} from "@/components/dashboard/shared"
import dynamic from "next/dynamic"

import { Skeleton } from "@/components/ui/skeleton"

// The chart library is the heaviest part of this page, so it loads as its own chunk and the rest shows first.
const RevenueCard = dynamic(
  () => import("@/components/dashboard/revenue-card").then((m) => m.RevenueCard),
  {
    loading: () => (
      <section className={cn(card, "flex flex-1 flex-col gap-4")}>
        <Skeleton className="h-6 w-36" />
        <Skeleton className="h-10 w-48" />
        <Skeleton className="h-60 w-full" />
      </section>
    ),
  }
)
import { RecentInvoicesCard } from "@/components/dashboard/recent-invoices-card"
import { ClientAvatar } from "@/components/client-avatar"

/* ---------- Numbers come from the signed-in user's invoices in the database ---------- */
const inr = formatINR

/** Signed month-over-month change, e.g. { text: "+8%", down: false }. */
function change(cur: number, prev: number) {
  if (!prev) return { text: cur ? "New" : "0%", down: false }
  const p = Math.round(((cur - prev) / prev) * 100)
  return { text: `${p > 0 ? "+" : ""}${p}%`, down: p < 0 }
}

type Range = "month" | "quarter" | "year"
/** First day of the month `back` months before today's month, as yyyy-mm-dd. */
function monthStart(today: string, back: number) {
  const [y, m] = today.split("-").map(Number)
  const d = new Date(y, m - 1 - back, 1)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-01`
}
const ranges: { value: Range; label: string; months: number }[] = [
  { value: "month", label: "This month", months: 1 },
  { value: "quarter", label: "Last 3 months", months: 3 },
  { value: "year", label: "This year", months: 12 },
]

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
    <section className={cn(card, "flex flex-col p-4")}>
      <div className="flex items-center gap-3 text-base font-medium">
        <IconBubble icon={icon} />
        {label}
      </div>
      <p className="mt-2 text-2xl font-medium tracking-tight tabular-nums">
        {value}
      </p>
      <div className="mt-2">
        <Delta value={delta} label={deltaLabel} down={down} />
      </div>
    </section>
  )
}

/* ---------- Outstanding by age ---------- */
type AgeBucket = { label: string; amount: number; count: number; bar: string; dot: string }

/** Unpaid invoices split by how late they are (relative to today), so it always adds up to "Total outstanding". */
function ageBuckets(unpaid: Invoice[], daysFromToday: (iso: string) => number): AgeBucket[] {
  const b: AgeBucket[] = [
    { label: "Not due", amount: 0, count: 0, bar: "bg-primary/40", dot: "bg-primary/40" },
    { label: "1–30 days", amount: 0, count: 0, bar: "bg-warning", dot: "bg-warning" },
    { label: "31–60 days", amount: 0, count: 0, bar: "bg-destructive/60", dot: "bg-destructive/60" },
    { label: "60+ days", amount: 0, count: 0, bar: "bg-destructive", dot: "bg-destructive" },
  ]
  for (const inv of unpaid) {
    const late = -daysFromToday(inv.dueDate)
    const i = late <= 0 ? 0 : late <= 30 ? 1 : late <= 60 ? 2 : 3
    b[i].amount += inv.amount
    b[i].count += 1
  }
  return b
}

function AgeingBar({ buckets }: { buckets: AgeBucket[] }) {
  const total = buckets.reduce((t, x) => t + x.amount, 0)
  return (
    <div className="mt-6">
      <div className="flex h-2 gap-0.5 overflow-hidden rounded-full bg-muted" role="img"
        aria-label={total ? "Outstanding amount by how late it is" : "Nothing outstanding"}>
        {buckets.map((x) =>
          x.amount > 0 ? (
            <span key={x.label} className={cn("h-full rounded-full", x.bar)} style={{ flexGrow: x.amount }} />
          ) : null
        )}
      </div>
      <dl className="mt-3 grid grid-cols-4 gap-2">
        {buckets.map((x) => (
          <div key={x.label} className="min-w-0">
            <dt className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <span className={cn("size-2 shrink-0 rounded-full", x.dot)} />
              <span className="truncate">{x.label}</span>
            </dt>
            <dd className="mt-0.5 truncate text-sm font-medium tabular-nums">
              {formatINRCompact(x.amount)}
            </dd>
            <dd className="text-xs text-muted-foreground tabular-nums">
              {x.count} {x.count === 1 ? "invoice" : "invoices"}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  )
}

/* ---------- Needs attention: one slim strip, so the page never has to scroll ---------- */
function NeedsAttention({
  items,
  onMarkPaid,
}: {
  items: Invoice[]
  onMarkPaid: (inv: Invoice) => void
}) {
  const { getClient, getClientName } = useData()
  if (items.length === 0) return null
  const inv = items[0]
  const late = inv.status === "overdue"
  const more = items.length - 1
  return (
    <section
      id="needs-attention"
      aria-label="Needs attention"
      className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl border bg-card px-4 py-2.5"
    >
      <span className="flex items-center gap-2 text-sm font-medium">
        <AlertTriangleIcon className={cn("size-4", late ? "text-destructive" : "text-warning")} />
        Needs attention
      </span>
      <Link href={`/dashboard/invoices/${inv.id}`} className="min-w-0 flex-1 text-sm">
        <span className="font-medium">{titleCase(getClientName(inv.clientId))}</span>{" "}
        <span className="text-muted-foreground tabular-nums">
          {inv.id} ·{" "}
          <span className={late ? "text-destructive" : undefined}>{dueText(inv)}</span>
        </span>
      </Link>
      <span className="text-sm font-semibold tabular-nums">{formatINR(inv.amount)}</span>
      <div className="flex items-center gap-2">
        <Button variant="outline" size="sm" onClick={() => remindOnWhatsApp(inv, getClient(inv.clientId))}>
          <SendIcon /> Remind
        </Button>
        <Button size="sm" onClick={() => onMarkPaid(inv)}>
          <CheckIcon /> Mark paid
        </Button>
        {more > 0 && (
          <Link
            href="/dashboard/invoices?status=unpaid"
            className="text-sm font-medium text-primary"
          >
            +{more} more
          </Link>
        )}
      </div>
    </section>
  )
}

/* ---------- Page ---------- */
export function DesktopDashboard() {
  const user = useUser()
  const {
    invoices: allInvoices,
    clients,
    today,
    daysFromToday,
    getClient,
    getMonthlyData,
  } = useData()
  const markPaid = useMarkPaid()
  const [hidden, setHidden] = React.useState(false)

  const [range, setRange] = React.useState<Range>("year")
  // Needs attention ignores the date range, like the live line above.
  const attention = getAttention(allInvoices)
  const sendReminder = () => {
    const first = attention[0]
    if (!first) return toast("Nothing to remind: no overdue or upcoming invoices")
    document
      .getElementById("needs-attention")
      ?.scrollIntoView({ behavior: "smooth", block: "start" })
    remindOnWhatsApp(first, getClient(first.clientId))
  }
  const r = ranges.find((x) => x.value === range)!

  // Everything on the dashboard reads from the invoices issued inside the range.
  const from = r.value === "year" ? `${today.slice(0, 4)}-01-01` : monthStart(today, r.months - 1)
  const invoices = allInvoices.filter(
    (i) => i.issueDate >= from && i.issueDate <= today
  )
  const tot = (st: Filter) => {
    const l = invoices.filter((i) => i.status === st)
    return { amount: l.reduce((t, i) => t + i.amount, 0), count: l.length }
  }
  const s = {
    revenue: tot("paid"),
    pending: tot("sent"),
    overdue: tot("overdue"),
    clients: { total: clients.length },
  }
  const months = getMonthlyData(r.months)
  const last = months[months.length - 1]
  const prev = months[months.length - 2] ?? { collected: 0 }
  const outstanding = s.pending.amount + s.overdue.amount
  const ageing = ageBuckets(
    invoices.filter((i) => i.status === "sent" || i.status === "overdue"),
    daysFromToday
  )
  // The next invoice that falls due (not late yet), whatever the date range.
  const nextDue = allInvoices
    .filter((i) => i.status === "sent")
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate))[0]
  const collectedChange = change(last.collected, prev.collected)

  return (
    <div className={cn(pageContainer, "flex flex-col gap-4 py-4 pb-5 max-md:hidden xl:h-[calc(100svh-5rem)] xl:min-h-0")}>
      {/* Title row */}
      <div className="flex items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight">
            Hello, {titleCase(user.name.split(" ")[0])}
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {new Date(today + "T00:00:00").toLocaleDateString("en-IN", {
              weekday: "long",
              day: "numeric",
              month: "long",
            })}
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
      <div className="grid gap-4 xl:min-h-0 xl:flex-1 @4xl/main:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)]">
        {/* LEFT: Total Balance + Earning Overview */}
        <div className="flex flex-col gap-4 xl:min-h-0">
          <section className={cn(card, "relative")}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3 text-base font-medium">
                <IconBubble icon={WalletIcon} />
                Total outstanding
              </div>
              {/* <Pill>₹ INR</Pill> */}
            </div>
            <div className="mt-3 flex items-center gap-4">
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
            <AgeingBar buckets={ageing} />
            <div className="mt-4 grid grid-cols-3 gap-3">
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

          <RevenueCard className="xl:min-h-0" />
        </div>

        {/* RIGHT: stats, net profit, report, goals */}
        <div className="grid grid-cols-2 [grid-template-rows:auto_auto_minmax(0,1fr)] gap-4 xl:min-h-0">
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

          <section className={cn(card, "flex flex-col p-4")}>
            <div className="flex items-center gap-3 text-base font-medium">
              <IconBubble icon={TrendingUpIcon} />
              Pending
            </div>
            <p className="mt-2 text-2xl font-medium tracking-tight tabular-nums">
              {inr(s.pending.amount)}
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              {s.pending.count} {s.pending.count === 1 ? "invoice" : "invoices"} awaiting payment
            </p>
            <div className="mt-2 border-t pt-2 text-sm">
              {nextDue ? (
                <Link
                  href={`/dashboard/invoices/${nextDue.id}`}
                  className="flex items-baseline justify-between gap-3"
                >
                  <span className="min-w-0 truncate">
                    <span className="text-muted-foreground">Next due · </span>
                    <span className="font-medium">
                      {titleCase(getClient(nextDue.clientId)?.name ?? "Unknown client")}
                    </span>{" "}
                    <span className="text-xs text-muted-foreground">{dueText(nextDue)}</span>
                  </span>
                  <span className="font-semibold tabular-nums">{inr(nextDue.amount)}</span>
                </Link>
              ) : (
                <p className="text-muted-foreground">No upcoming due dates.</p>
              )}
            </div>
          </section>

          {/* Clients: same neutral card as the others */}
          <section className={cn(card, "flex flex-col p-4")}>
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 text-base font-medium">
                <IconBubble icon={UsersIcon} />
                Clients
              </div>
              <Link
                href="/dashboard/clients"
                aria-label="Open clients"
                className="text-sm font-medium text-primary"
              >
                View all
              </Link>
            </div>
            <p className="mt-2 text-2xl font-medium tracking-tight tabular-nums">
              {s.clients.total}
            </p>
            <div className="mt-2 flex items-center justify-between gap-3">
              <div className="flex items-center">
                {clients.slice(0, 5).map((c, i) => (
                  <ClientAvatar
                    key={c.id}
                    name={titleCase(c.name)}
                    className={cn("size-8 ring-2 ring-card", i > 0 && "-ml-2")}
                  />
                ))}
                {clients.length > 5 && (
                  <span className="-ml-2 flex size-8 items-center justify-center rounded-full bg-muted text-xs font-medium ring-2 ring-card">
                    +{clients.length - 5}
                  </span>
                )}
                {clients.length === 0 && (
                  <span className="text-sm text-muted-foreground">No clients yet</span>
                )}
              </div>
              {clients.length <= 2 && (
                <Link
                  href="/dashboard/clients?add=1"
                  className="inline-flex h-8 items-center gap-1.5 rounded-full bg-muted/70 px-3 text-sm font-medium"
                >
                  <PlusIcon className="size-3.5" /> Add client
                </Link>
              )}
            </div>
          </section>

          <RecentInvoicesCard
            invoices={invoices}
            onMarkPaid={markPaid}
            className="col-span-2 min-h-0 overflow-hidden"
          />
        </div>
      </div>
    </div>
  )
}
