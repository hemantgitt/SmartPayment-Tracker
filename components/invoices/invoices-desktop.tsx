"use client"

import * as React from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import {
  AlertTriangleIcon,
  ArrowDownIcon,
  ArrowUpDownIcon,
  ArrowUpIcon,
  CheckCircle2Icon,
  CheckIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  DownloadIcon,
  FileTextIcon,
  FilterXIcon,
  PenLineIcon,
  PlusIcon,
  SearchIcon,
  SendIcon,
  WalletIcon,
} from "lucide-react"
import type { DateRange } from "react-day-picker"

import { ClientAvatar } from "@/components/client-avatar"
import { useData } from "@/components/data-provider"
import { remindOnWhatsApp } from "@/components/dashboard/shared"
import { InvoiceStatusPill, statusLabel } from "@/components/invoice-status-badge"
import { DateRangeFilter, toISODate } from "@/components/invoices/date-range-filter"
import { canMarkPaid, InvoiceActions } from "@/components/invoices/invoice-actions"
import { useMarkPaid } from "@/components/invoices/use-mark-paid"
import { Button, buttonVariants } from "@/components/ui/button"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { formatDate, formatINR } from "@/lib/format"
import type { Invoice, InvoiceStatus } from "@/lib/types"
import { cn, titleCase } from "@/lib/utils"

export type DesktopTab = "all" | "unpaid" | InvoiceStatus

const PAGE_SIZE = 10

const STATUS_ITEMS = [
  { value: "all", label: "All statuses" },
  { value: "unpaid", label: "Outstanding" },
  { value: "sent", label: "Pending" },
  { value: "overdue", label: "Overdue" },
  { value: "paid", label: "Paid" },
  { value: "draft", label: "Draft" },
]

type SortKey = "due" | "amount"

/** CSV cell: quoted when it holds a comma, quote or newline. */
const csv = (v: string | number) => {
  const s = String(v)
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

function SortHead({
  label,
  active,
  dir,
  onClick,
  className,
}: {
  label: string
  active: boolean
  dir: "asc" | "desc"
  onClick: () => void
  className?: string
}) {
  const Icon = !active ? ArrowUpDownIcon : dir === "asc" ? ArrowUpIcon : ArrowDownIcon
  return (
    <TableHead
      className={className}
      aria-sort={active ? (dir === "asc" ? "ascending" : "descending") : "none"}
    >
      <button
        type="button"
        onClick={onClick}
        className={cn(
          "inline-flex items-center gap-1 rounded-sm hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring",
          active ? "text-foreground" : "text-muted-foreground"
        )}
      >
        {label}
        <Icon className={cn("size-3.5", !active && "opacity-50")} />
      </button>
    </TableHead>
  )
}

function QuickAction({
  label,
  onClick,
  children,
}: {
  label: string
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <Tooltip>
      <TooltipTrigger
        render={<Button variant="ghost" size="icon-sm" aria-label={label} onClick={onClick} />}
      >
        {children}
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  )
}

export function InvoicesDesktop({
  initialTab,
  onDelete,
}: {
  initialTab: DesktopTab
  onDelete: (inv: Invoice) => void
}) {
  const router = useRouter()
  const { invoices: list, clients, getClient, getClientName } = useData()
  const markPaid = useMarkPaid()

  const [tab, setTab] = React.useState<DesktopTab>(initialTab)
  const [query, setQuery] = React.useState("")
  const [clientId, setClientId] = React.useState("all")
  const [range, setRange] = React.useState<DateRange | undefined>()
  const [sort, setSort] = React.useState<{ key: SortKey; dir: "asc" | "desc" } | null>(null)
  const [page, setPage] = React.useState(1)

  const q = query.trim().toLowerCase()
  const from = range?.from ? toISODate(range.from) : null
  const to = range?.from ? toISODate(range.to ?? range.from) : null

  const matches = (i: Invoice, t: DesktopTab) =>
    t === "all" || (t === "unpaid" ? i.status === "sent" || i.status === "overdue" : i.status === t)

  const filtered = list
    .filter((i) => {
      if (!matches(i, tab)) return false
      if (clientId !== "all" && i.clientId !== clientId) return false
      if (from && to && (i.issueDate < from || i.issueDate > to)) return false
      if (q && !`${i.id} ${getClientName(i.clientId)}`.toLowerCase().includes(q)) return false
      return true
    })
    .sort((a, b) => {
      if (!sort) return 0 // keep the list's own order (newest first)
      const d = sort.key === "due" ? a.dueDate.localeCompare(b.dueDate) : a.amount - b.amount
      return sort.dir === "asc" ? d : -d
    })

  const hasFilters = tab !== "all" || clientId !== "all" || !!range?.from || !!q
  const clearFilters = () => {
    setTab("all")
    setClientId("all")
    setRange(undefined)
    setQuery("")
    setPage(1)
  }
  // Any filter or sort change goes back to page 1.
  const change = <T,>(set: (v: T) => void) => (v: T) => {
    set(v)
    setPage(1)
  }

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const current = Math.min(page, pageCount)
  const first = (current - 1) * PAGE_SIZE
  const visible = filtered.slice(first, first + PAGE_SIZE)
  const total = filtered.reduce((t, i) => t + i.amount, 0)

  const toggleSort = (key: SortKey) => {
    setPage(1)
    setSort((s) =>
      !s || s.key !== key ? { key, dir: "asc" } : s.dir === "asc" ? { key, dir: "desc" } : null
    )
  }

  function exportCsv() {
    const head = ["Invoice no.", "Client", "Issued", "Due", "Amount (INR)", "Status", "Paid on"]
    const rows = filtered.map((i) => [
      i.id,
      titleCase(getClientName(i.clientId)),
      i.issueDate,
      i.dueDate,
      i.amount,
      statusLabel(i.status),
      i.paidDate ?? "",
    ])
    const body = [head, ...rows].map((r) => r.map(csv).join(",")).join("\n")
    const url = URL.createObjectURL(new Blob(["\ufeff" + body], { type: "text/csv;charset=utf-8" }))
    const a = document.createElement("a")
    a.href = url
    a.download = `invoices-${toISODate(new Date())}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  // Summary cards cover every invoice; clicking one filters the table.
  const sumOf = (f: (i: Invoice) => boolean) => {
    const l = list.filter(f)
    return { amount: l.reduce((t, i) => t + i.amount, 0), count: l.length }
  }
  const cards: {
    tab: DesktopTab
    label: string
    icon: React.ComponentType<{ className?: string }>
    iconCls: string
    data: ReturnType<typeof sumOf>
  }[] = [
    { tab: "unpaid", label: "Outstanding", icon: WalletIcon, iconCls: "bg-warning/10 text-warning", data: sumOf((i) => i.status === "sent" || i.status === "overdue") },
    { tab: "overdue", label: "Overdue", icon: AlertTriangleIcon, iconCls: "bg-destructive/10 text-destructive", data: sumOf((i) => i.status === "overdue") },
    { tab: "paid", label: "Paid", icon: CheckCircle2Icon, iconCls: "bg-success/10 text-success", data: sumOf((i) => i.status === "paid") },
    { tab: "draft", label: "Draft", icon: PenLineIcon, iconCls: "bg-muted text-muted-foreground", data: sumOf((i) => i.status === "draft") },
  ]

  return (
    <div className="flex flex-col gap-4 max-lg:hidden">
      {/* Title row */}
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-baseline gap-3">
          <h1 className="hidden text-2xl font-semibold tracking-tight xl:block">Invoices</h1>
          <span className="text-sm text-muted-foreground tabular-nums">
            {list.length} {list.length === 1 ? "invoice" : "invoices"}
          </span>
        </div>
        <Link href="/dashboard/invoices/new" className={buttonVariants()}>
          <PlusIcon />
          New invoice
        </Link>
      </div>

      {/* Compact summary cards */}
      <div className="grid grid-cols-4 gap-3">
        {cards.map((c) => {
          const active = tab === c.tab
          const zero = c.data.amount === 0
          return (
            <button
              key={c.tab}
              type="button"
              aria-pressed={active}
              onClick={() => change(setTab)(active ? "all" : c.tab)}
              className={cn(
                "flex items-center gap-3 rounded-xl border bg-card p-3 text-left transition-colors hover:bg-muted/40 focus-visible:ring-2 focus-visible:ring-ring",
                active && "border-primary bg-primary/5 ring-1 ring-primary",
                zero && !active && "opacity-60"
              )}
            >
              <span className={cn("flex size-9 shrink-0 items-center justify-center rounded-lg", zero ? "bg-muted text-muted-foreground" : c.iconCls)}>
                <c.icon className="size-4" />
              </span>
              <span className="min-w-0">
                <span className="block text-xs text-muted-foreground">{c.label}</span>
                <span className={cn("block text-lg leading-tight font-semibold tabular-nums", zero && "text-muted-foreground")}>
                  {formatINR(c.data.amount)}
                </span>
                <span className="block text-xs text-muted-foreground tabular-nums">
                  {c.data.count} {c.data.count === 1 ? "invoice" : "invoices"}
                </span>
              </span>
            </button>
          )
        })}
      </div>

      {/* One card: toolbar attached to the table */}
      <section className="overflow-hidden rounded-xl border bg-card">
        <div className="flex flex-wrap items-center gap-2 border-b p-3">
          <div className="relative w-72">
            <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="search"
              value={query}
              onChange={(e) => change(setQuery)(e.target.value)}
              placeholder="Search invoice or client…"
              aria-label="Search invoices"
              className="pl-8"
            />
          </div>
          <div className="ml-auto flex flex-wrap items-center gap-2">
            <Select items={STATUS_ITEMS} value={tab} onValueChange={(v) => change(setTab)((v ?? "all") as DesktopTab)}>
              <SelectTrigger className="w-40" aria-label="Filter by status">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {STATUS_ITEMS.map((t) => (
                  <SelectItem key={t.value} value={t.value}>
                    {t.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select
              items={[{ value: "all", label: "All clients" }, ...clients.map((c) => ({ value: c.id, label: titleCase(c.name) }))]}
              value={clientId}
              onValueChange={(v) => change(setClientId)(v ?? "all")}
            >
              <SelectTrigger className="w-44" aria-label="Filter by client">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All clients</SelectItem>
                {clients.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {titleCase(c.name)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <DateRangeFilter value={range} onChange={change(setRange)} />
            {hasFilters && (
              <Button variant="ghost" onClick={clearFilters}>
                <FilterXIcon /> Clear filters
              </Button>
            )}
            <Button variant="outline" onClick={exportCsv} disabled={filtered.length === 0}>
              <DownloadIcon /> Export CSV
            </Button>
          </div>
        </div>

        {filtered.length === 0 ? (
          <Empty className="m-6 border border-dashed">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <FileTextIcon />
              </EmptyMedia>
              <EmptyTitle>{hasFilters ? "No matching invoices" : "No invoices yet"}</EmptyTitle>
              <EmptyDescription>
                {hasFilters
                  ? "Nothing matches these filters. Try changing or clearing them."
                  : "Create your first invoice to start tracking payments."}
              </EmptyDescription>
            </EmptyHeader>
            <EmptyContent>
              {hasFilters ? (
                <Button variant="outline" onClick={clearFilters}>
                  Clear filters
                </Button>
              ) : (
                <Link href="/dashboard/invoices/new" className={buttonVariants()}>
                  <PlusIcon /> New invoice
                </Link>
              )}
            </EmptyContent>
          </Empty>
        ) : (
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/40 hover:bg-muted/40">
                <TableHead className="pl-4">Client</TableHead>
                <TableHead>Invoice no.</TableHead>
                <TableHead>Issued</TableHead>
                <SortHead label="Due" active={sort?.key === "due"} dir={sort?.dir ?? "asc"} onClick={() => toggleSort("due")} />
                <SortHead
                  label="Amount"
                  active={sort?.key === "amount"}
                  dir={sort?.dir ?? "asc"}
                  onClick={() => toggleSort("amount")}
                  className="text-right [&_button]:ml-auto"
                />
                <TableHead>Status</TableHead>
                <TableHead className="w-44 pr-3">
                  <span className="sr-only">Actions</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {visible.map((inv) => {
                const name = titleCase(getClientName(inv.clientId))
                const unpaid = canMarkPaid(inv)
                const href = `/dashboard/invoices/${inv.id}`
                return (
                  <TableRow
                    key={inv.id}
                    onClick={() => router.push(href)}
                    className="group/row cursor-pointer hover:bg-muted/50"
                  >
                    <TableCell className="py-2 pl-4">
                      <Link
                        href={href}
                        onClick={(e) => e.stopPropagation()}
                        className="flex items-center gap-3"
                      >
                        <ClientAvatar name={name} className="size-8 text-xs" />
                        <span className="font-medium">{name}</span>
                      </Link>
                    </TableCell>
                    <TableCell className="py-2 text-muted-foreground tabular-nums">{inv.id}</TableCell>
                    <TableCell className="py-2 text-muted-foreground tabular-nums">{formatDate(inv.issueDate)}</TableCell>
                    <TableCell className={cn("py-2 tabular-nums", inv.status === "overdue" && "font-medium text-destructive")}>
                      {formatDate(inv.dueDate)}
                    </TableCell>
                    <TableCell className="py-2 text-right font-medium tabular-nums">{formatINR(inv.amount)}</TableCell>
                    <TableCell className="py-2">
                      <InvoiceStatusPill status={inv.status} />
                    </TableCell>
                    <TableCell className="py-2 pr-3" onClick={(e) => e.stopPropagation()}>
                      <div className="flex items-center justify-end gap-0.5">
                        <div className="flex items-center opacity-0 transition-opacity group-focus-within/row:opacity-100 group-hover/row:opacity-100">
                          {inv.status !== "draft" && (
                            <QuickAction label="Download PDF" onClick={() => router.push(`${href}?print=1`)}>
                              <DownloadIcon />
                            </QuickAction>
                          )}
                          {unpaid && (
                            <QuickAction label="Send reminder" onClick={() => remindOnWhatsApp(inv, getClient(inv.clientId))}>
                              <SendIcon />
                            </QuickAction>
                          )}
                          {unpaid && (
                            <QuickAction label="Mark paid" onClick={() => markPaid(inv)}>
                              <CheckIcon />
                            </QuickAction>
                          )}
                        </div>
                        <InvoiceActions
                          invoice={inv}
                          onView={() => router.push(href)}
                          onMarkPaid={markPaid}
                          onDelete={onDelete}
                        />
                      </div>
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        )}

        {/* Footer: count, total of what is filtered, pagination */}
        {filtered.length > 0 && (
          <div className="flex items-center justify-between gap-4 border-t px-4 py-2.5 text-sm">
            <p className="text-muted-foreground tabular-nums">
              {filtered.length > PAGE_SIZE
                ? `Showing ${first + 1}–${first + visible.length} of ${filtered.length}`
                : `${filtered.length} ${filtered.length === 1 ? "invoice" : "invoices"}`}
              {" · "}
              Total <span className="font-semibold text-foreground">{formatINR(total)}</span>
            </p>
            {filtered.length > PAGE_SIZE && (
              <div className="flex items-center gap-2">
                <Button variant="outline" size="sm" onClick={() => setPage(current - 1)} disabled={current === 1}>
                  <ChevronLeftIcon /> Previous
                </Button>
                <span className="px-1 tabular-nums">
                  Page {current} of {pageCount}
                </span>
                <Button variant="outline" size="sm" onClick={() => setPage(current + 1)} disabled={current === pageCount}>
                  Next <ChevronRightIcon />
                </Button>
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  )
}
