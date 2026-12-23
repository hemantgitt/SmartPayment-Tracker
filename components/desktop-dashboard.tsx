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
import { useData } from "@/components/data-provider"
import { useMarkPaid } from "@/components/invoices/use-mark-paid"
import type { Invoice } from "@/lib/types"
import { useUser } from "@/components/user-provider"
import { cn } from "@/lib/utils"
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

/* ---------- Needs attention ---------- */
function NeedsAttention({
  items,
  onMarkPaid,
}: {
  items: Invoice[]
  onMarkPaid: (inv: Invoice) => void
}) {
  const { getClient, getClientName } = useData()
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
                  onClick={() => remindOnWhatsApp(inv, getClient(inv.clientId))}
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
    <div className={cn(pageContainer, "flex flex-col gap-5 py-6 pb-10 max-md:hidden")}>
      {/* Title row */}
      <div className="flex items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight">
            Hello, {user.name.split(" ")[0]}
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
            <AgeingBar buckets={ageing} />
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
            <div className="mt-6 border-t pt-4 text-sm">
              {nextDue ? (
                <>
                  <p className="text-muted-foreground">Next due</p>
                  <Link
                    href={`/dashboard/invoices/${nextDue.id}`}
                    className="mt-1 flex items-baseline justify-between gap-3"
                  >
                    <span className="min-w-0">
                      <span className="block truncate font-medium">
                        {getClient(nextDue.clientId)?.name ?? "Unknown client"}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {nextDue.id} · {dueText(nextDue)}
                      </span>
                    </span>
                    <span className="font-semibold tabular-nums">
                      {inr(nextDue.amount)}
                    </span>
                  </Link>
                </>
              ) : (
                <p className="text-muted-foreground">No upcoming due dates.</p>
              )}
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
                {s.clients.total === 1 ? "client" : "clients"} in your list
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
