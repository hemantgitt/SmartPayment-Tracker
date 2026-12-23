"use client"

import * as React from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  FileTextIcon,
  FilterXIcon,
  PlusIcon,
  SearchIcon,
} from "lucide-react"
import type { DateRange } from "react-day-picker"
import { toast } from "sonner"

import { ClientAvatar } from "@/components/client-avatar"
import { InvoiceStatusPill, statusLabel } from "@/components/invoice-status-badge"
import { InvoiceActions } from "@/components/invoices/invoice-actions"
import { InvoicesDesktop } from "@/components/invoices/invoices-desktop"
import { InvoicesMobile } from "@/components/invoices/invoices-mobile"
import { InvoiceViewSheet } from "@/components/invoices/invoice-view-sheet"
import {
  DateRangeFilter,
  toISODate,
} from "@/components/invoices/date-range-filter"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button, buttonVariants } from "@/components/ui/button"
import { daysFromToday } from "@/components/dashboard/shared"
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
import { formatDate, formatINR } from "@/lib/format"
import { deleteInvoiceAction } from "@/app/actions/invoices"
import { useData } from "@/components/data-provider"
import { invoiceLabel } from "@/lib/invoice-label"
import { useMarkPaid } from "@/components/invoices/use-mark-paid"
import type { Invoice, InvoiceStatus } from "@/lib/types"

const PAGE_SIZE = 10

// "unpaid" (pending + overdue) isn't a tab: it is set by the Outstanding summary card and by links.
type Tab = "all" | "unpaid" | InvoiceStatus
const TABS: { value: Tab; label: string }[] = [
  { value: "all", label: "All" },
  { value: "sent", label: "Pending" },
  { value: "overdue", label: "Overdue" },
  { value: "paid", label: "Paid" },
  { value: "draft", label: "Draft" },
]

/** "in 16 days" / "35 days overdue" / "Paid on 4 Oct" under the due date. */
function dueHint(inv: Invoice) {
  if (inv.status === "draft") return null
  if (inv.status === "paid")
    return inv.paidDate
      ? `Paid on ${new Date(inv.paidDate + "T00:00:00").toLocaleDateString("en-IN", { day: "numeric", month: "short" })}`
      : null
  const d = daysFromToday(inv.dueDate)
  const days = (n: number) => `${n} ${n === 1 ? "day" : "days"}`
  if (inv.status === "overdue" || d < 0) return `${days(Math.max(1, -d))} overdue`
  return d === 0 ? "due today" : `in ${days(d)}`
}

function DueCell({ inv }: { inv: Invoice }) {
  const hint = dueHint(inv)
  const late = inv.status === "overdue"
  return (
    <span className="flex flex-col">
      <span className={late ? "font-medium text-destructive" : undefined}>
        {formatDate(inv.dueDate)}
      </span>
      {hint && (
        <span
          className={
            late ? "text-xs text-destructive/80" : "text-xs text-muted-foreground"
          }
        >
          {hint}
        </span>
      )}
    </span>
  )
}

export type { Tab as InvoiceTab }
export function InvoicesView({ initialTab = "all" }: { initialTab?: Tab }) {
  const { invoices: list, clients, getClientName } = useData()
  const markPaidWithUndo = useMarkPaid()
  const [, startTransition] = React.useTransition()
  const statusItems = [
    ...TABS.map((t) => ({ value: t.value as string, label: t.value === "all" ? "All statuses" : t.label })),
    // Set by the Outstanding card and by links; not one of the five tabs.
    { value: "unpaid", label: "Outstanding" },
  ]
  const clientItems = [
    { value: "all", label: "All clients" },
    ...clients.map((c) => ({ value: c.id, label: c.name })),
  ]
  const [tab, setTab] = React.useState<Tab>(initialTab)
  const [clientId, setClientId] = React.useState("all")
  const [range, setRange] = React.useState<DateRange | undefined>()
  const [query, setQuery] = React.useState("")
  const [viewing, setViewing] = React.useState<Invoice | null>(null)
  const [deleting, setDeleting] = React.useState<Invoice | null>(null)

  const q = query.trim().toLowerCase()
  const from = range?.from ? toISODate(range.from) : null
  const to = range?.from ? toISODate(range.to ?? range.from) : null

  // Everything except the status tab, so tab counts reflect the other filters.
  const base = list.filter((i) => {
    if (clientId !== "all" && i.clientId !== clientId) return false
    if (from && to && (i.issueDate < from || i.issueDate > to)) return false
    if (q && !`${i.id} ${getClientName(i.clientId)}`.toLowerCase().includes(q))
      return false
    return true
  })
  // "Unpaid" = sent + overdue, i.e. everything still to be collected.
  const matches = (i: Invoice, t: Tab) =>
    t === "all" ||
    (t === "unpaid"
      ? i.status === "sent" || i.status === "overdue"
      : i.status === t)
  const filtered = base.filter((i) => matches(i, tab))
  const count = (t: Tab) => base.filter((i) => matches(i, t)).length

  // Pagination. The page resets to 1 whenever a filter changes (its "sig" no longer matches).
  const sig = [tab, clientId, from, to, q].join("|")
  const [pageState, setPageState] = React.useState({ sig, page: 1 })
  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const page = Math.min(pageState.sig === sig ? pageState.page : 1, pageCount)
  const setPage = (p: number) => setPageState({ sig, page: p })
  const firstIndex = (page - 1) * PAGE_SIZE
  const visible = filtered.slice(firstIndex, firstIndex + PAGE_SIZE)

  const hasFilters = tab !== "all" || clientId !== "all" || !!range?.from || !!q
  const clearFilters = () => {
    setTab("all")
    setClientId("all")
    setRange(undefined)
    setQuery("")
  }

  function markPaid(inv: Invoice) {
    markPaidWithUndo(inv, () => setViewing(null))
  }

  function confirmDelete() {
    if (!deleting) return
    const target = deleting
    const label = invoiceLabel(getClientName(target.clientId), target.id)
    setDeleting(null)
    startTransition(async () => {
      const tid = toast.loading(`Deleting ${label}…`)
      const res = await deleteInvoiceAction(target.id)
      if (res.ok) toast.success(`${label} deleted`, { id: tid })
      else toast.error(res.error, { id: tid })
    })
  }

  const actions = (inv: Invoice) => (
    <InvoiceActions
      invoice={inv}
      onView={setViewing}
      onMarkPaid={markPaid}
      onDelete={setDeleting}
    />
  )

  const router = useRouter()
  const open = (inv: Invoice) => router.push(`/dashboard/invoices/${inv.id}`)

  // Summary strip: totals over every invoice; clicking one filters the list.
  const sumOf = (f: (i: Invoice) => boolean) => {
    const l = list.filter(f)
    return { amount: l.reduce((t, i) => t + i.amount, 0), count: l.length }
  }
  const summary: { tab: Tab; label: string; tone: string; data: ReturnType<typeof sumOf> }[] = [
    { tab: "unpaid", label: "Outstanding", tone: "bg-warning", data: sumOf((i) => i.status === "sent" || i.status === "overdue") },
    { tab: "overdue", label: "Overdue", tone: "bg-destructive", data: sumOf((i) => i.status === "overdue") },
    { tab: "paid", label: "Paid", tone: "bg-success", data: sumOf((i) => i.status === "paid") },
    { tab: "draft", label: "Draft", tone: "bg-muted-foreground", data: sumOf((i) => i.status === "draft") },
  ]

  return (
    <>
      <InvoicesMobile initialTab={initialTab} onDelete={setDeleting} />
      <InvoicesDesktop initialTab={initialTab} onDelete={setDeleting} />
      {/* Tablet only (md to lg): the card list below. Desktop has its own table above. */}
      <div className="contents max-md:hidden lg:hidden">
      {/* Title + primary action. The page title itself lives in the app bar below xl. */}
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-baseline gap-3">
          <h1 className="hidden text-2xl font-semibold tracking-tight xl:block">
            Invoices
          </h1>
          <span className="text-sm text-muted-foreground tabular-nums">
            {hasFilters
              ? `${filtered.length} of ${list.length}`
              : list.length}{" "}
            {list.length === 1 ? "invoice" : "invoices"}
          </span>
        </div>
        <Link
          href="/dashboard/invoices/new"
          className={buttonVariants({ className: "max-md:hidden" })}
        >
          <PlusIcon />
          New invoice
        </Link>
      </div>

      {/* Summary strip */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {summary.map((c) => {
          const active = tab === c.tab
          return (
            <button
              key={c.tab}
              type="button"
              aria-pressed={active}
              onClick={() => setTab(active ? "all" : c.tab)}
              className={`flex flex-col gap-0.5 rounded-2xl bg-card p-3.5 text-left lg:gap-1 lg:p-4 shadow-sm ring-1 transition-all hover:-translate-y-0.5 hover:shadow-md focus-visible:ring-2 focus-visible:ring-ring ${active ? "ring-2 ring-primary" : "ring-foreground/5"}`}
            >
              <span className="flex items-center gap-2 text-sm text-muted-foreground">
                <span className={`size-2 rounded-full ${c.tone}`} />
                {c.label}
              </span>
              <span className="text-lg font-semibold tracking-tight tabular-nums lg:text-xl">
                {formatINR(c.data.amount)}
              </span>
              <span className="text-xs text-muted-foreground tabular-nums">
                {c.data.count} {c.data.count === 1 ? "invoice" : "invoices"}
              </span>
            </button>
          )
        })}
      </div>

      {/* One toolbar row: status tabs, search, filters */}
      <div className="flex flex-col gap-2 lg:flex-row lg:flex-wrap lg:items-center">
        <div className="relative lg:ml-auto lg:w-60">
          <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search invoice or client…"
            aria-label="Search invoices"
            className="pl-9 max-lg:h-11 max-lg:rounded-full lg:pl-8"
          />
        </div>
        <div className="grid grid-cols-2 gap-2 max-lg:[&>:last-child]:col-span-2 lg:contents">
          <Select
            items={statusItems}
            value={tab}
            onValueChange={(v) => setTab((v ?? "all") as Tab)}
          >
            <SelectTrigger
              className="w-full max-lg:h-10 max-lg:rounded-full lg:w-40"
              aria-label="Filter by status"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {statusItems.map((t) => (
                <SelectItem key={t.value} value={t.value}>
                  {t.label}
                  <span className="ml-auto pl-3 text-xs tabular-nums text-muted-foreground">
                    {count(t.value as Tab)}
                  </span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select
            items={clientItems}
            value={clientId}
            onValueChange={(v) => setClientId(v ?? "all")}
          >
            <SelectTrigger
              className="w-full max-lg:h-10 max-lg:rounded-full lg:w-44"
              aria-label="Filter by client"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {clientItems.map((c) => (
                <SelectItem key={c.value} value={c.value}>
                  {c.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <DateRangeFilter value={range} onChange={setRange} />
        </div>
        {hasFilters && (
          <Button variant="ghost" onClick={clearFilters}>
            <FilterXIcon />
            Clear
          </Button>
        )}
      </div>

      {filtered.length === 0 ? (
        <Empty className="border border-dashed">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <FileTextIcon />
            </EmptyMedia>
            <EmptyTitle>
              {hasFilters ? "No matching invoices" : "No invoices yet"}
            </EmptyTitle>
            <EmptyDescription>
              {hasFilters
                ? `No ${tab === "all" ? "" : (tab === "unpaid" ? "outstanding" : statusLabel(tab).toLowerCase()) + " "}invoices match your filters. Try changing or clearing them.`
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
                <PlusIcon />
                New invoice
              </Link>
            )}
          </EmptyContent>
        </Empty>
      ) : (
        <div className="rounded-3xl bg-card p-2 shadow-sm ring-1 ring-foreground/5 max-lg:bg-transparent max-lg:p-0 max-lg:shadow-none max-lg:ring-0">
          {/* Desktop: table */}
          <div className="hidden lg:block">
            <Table>
              <TableHeader className="[&_tr]:border-0">
                <TableRow className="hover:bg-transparent">
                  <TableHead className="pl-4">Client</TableHead>
                  <TableHead>Issued</TableHead>
                  <TableHead>Due</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="w-12">
                    <span className="sr-only">Actions</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {visible.map((inv) => {
                  const name = getClientName(inv.clientId)
                  return (
                    <TableRow
                      key={inv.id}
                      onClick={() => open(inv)}
                      className="cursor-pointer border-0 hover:bg-muted/60"
                    >
                      <TableCell className="rounded-l-2xl py-3 pl-4">
                        <Link
                          href={`/dashboard/invoices/${inv.id}`}
                          onClick={(e) => e.stopPropagation()}
                          className="flex items-center gap-3"
                        >
                          <ClientAvatar name={name} className="size-10" />
                          <span className="flex flex-col">
                            <span className="font-medium">{name}</span>
                            <span className="text-xs text-muted-foreground tabular-nums">
                              {inv.id}
                            </span>
                          </span>
                        </Link>
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {formatDate(inv.issueDate)}
                      </TableCell>
                      <TableCell>
                        <DueCell inv={inv} />
                      </TableCell>
                      <TableCell className="text-right font-medium tabular-nums">
                        {formatINR(inv.amount)}
                      </TableCell>
                      <TableCell>
                        <InvoiceStatusPill status={inv.status} />
                      </TableCell>
                      <TableCell
                        className="rounded-r-2xl"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {actions(inv)}
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </div>

          {/* Phones and tablets: compact cards. Tap a card to open the invoice. */}
          <ul className="flex flex-col gap-2 lg:hidden">
            {visible.map((inv) => {
              const name = getClientName(inv.clientId)
              const hint = dueHint(inv)
              return (
                <li
                  key={inv.id}
                  className="flex items-center gap-1 rounded-2xl bg-card pr-1 shadow-sm ring-1 ring-foreground/5"
                >
                  <Link
                    href={`/dashboard/invoices/${inv.id}`}
                    className="flex min-w-0 flex-1 items-center gap-3 rounded-2xl p-3 active:bg-muted"
                  >
                    <ClientAvatar name={name} className="size-10" />
                    <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                      <span className="truncate font-semibold">{name}</span>
                      <span className="truncate text-xs text-muted-foreground tabular-nums">
                        #{inv.id.slice(-4)}
                        {inv.status === "draft" ? "" : ` · Due ${formatDate(inv.dueDate)}`}
                      </span>
                      {hint && (
                        <span
                          className={`truncate text-xs ${inv.status === "overdue" ? "text-destructive" : "text-muted-foreground"}`}
                        >
                          {hint}
                        </span>
                      )}
                    </span>
                    <span className="flex shrink-0 flex-col items-end gap-1.5">
                      <span className="font-semibold tabular-nums">
                        {formatINR(inv.amount)}
                      </span>
                      <InvoiceStatusPill status={inv.status} />
                    </span>
                  </Link>
                  {actions(inv)}
                </li>
              )
            })}
          </ul>

          {filtered.length > PAGE_SIZE && (
            <div className="flex flex-col items-center justify-between gap-3 px-2 py-3 sm:flex-row lg:px-4">
              <p className="text-sm text-muted-foreground tabular-nums">
                Showing {firstIndex + 1}–{firstIndex + visible.length} of{" "}
                {filtered.length}
              </p>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage(page - 1)}
                  disabled={page === 1}
                >
                  <ChevronLeftIcon />
                  Previous
                </Button>
                <span className="px-1 text-sm tabular-nums">
                  Page {page} of {pageCount}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage(page + 1)}
                  disabled={page === pageCount}
                >
                  Next
                  <ChevronRightIcon />
                </Button>
              </div>
            </div>
          )}
        </div>
      )}

      </div>

      <InvoiceViewSheet
        invoice={viewing}
        onClose={() => setViewing(null)}
        onMarkPaid={markPaid}
      />

      <AlertDialog
        open={!!deleting}
        onOpenChange={(o) => !o && setDeleting(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Delete {deleting ? invoiceLabel(getClientName(deleting.clientId), deleting.id) : ""}?
            </AlertDialogTitle>
            <AlertDialogDescription>
              This permanently removes the{" "}
              {deleting ? formatINR(deleting.amount) : ""} invoice for{" "}
              {deleting ? getClientName(deleting.clientId) : ""} and can&apos;t
              be undone.
              {deleting?.status === "paid" && " It is already marked as paid."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction variant="destructive" onClick={confirmDelete}>
              Delete invoice
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
