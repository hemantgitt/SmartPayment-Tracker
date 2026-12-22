"use client"

import * as React from "react"
import Link from "next/link"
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
import {
  InvoiceStatusBadge,
  InvoiceStatusDot,
  statusLabel,
} from "@/components/invoice-status-badge"
import { InvoiceActions } from "@/components/invoices/invoice-actions"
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
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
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
import {
  clients,
  deleteInvoice,
  getClientName,
  invoices as initialInvoices,
  updateInvoice,
  type Invoice,
  type InvoiceStatus,
} from "@/lib/mock-data"

const PAGE_SIZE = 7

type Tab = "all" | "unpaid" | InvoiceStatus
const TABS: { value: Tab; label: string }[] = [
  { value: "all", label: "All" },
  { value: "draft", label: "Draft" },
  { value: "sent", label: "Sent" },
  { value: "unpaid", label: "Unpaid" },
  { value: "paid", label: "Paid" },
  { value: "overdue", label: "Overdue" },
]

const statusItems = TABS.map((t) => ({
  value: t.value,
  label: t.value === "all" ? "All statuses" : t.label,
}))

function DueDate({ inv }: { inv: Invoice }) {
  return (
    <span
      className={
        inv.status === "overdue" ? "font-medium text-destructive" : undefined
      }
    >
      {formatDate(inv.dueDate)}
    </span>
  )
}

export type { Tab as InvoiceTab }
export function InvoicesView({ initialTab = "all" }: { initialTab?: Tab }) {
  const clientItems = [
    { value: "all", label: "All clients" },
    ...clients.map((c) => ({ value: c.id, label: c.name })),
  ]
  // Newest first.
  const [list, setList] = React.useState<Invoice[]>(() =>
    [...initialInvoices].sort(
      (a, b) =>
        b.issueDate.localeCompare(a.issueDate) || b.id.localeCompare(a.id)
    )
  )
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
    updateInvoice(inv.id, { status: "paid" })
    setList((prev) =>
      prev.map((i) => (i.id === inv.id ? { ...i, status: "paid" } : i))
    )
    setViewing(null)
    toast.success(`${inv.id} marked as paid`, {
      description: formatINR(inv.amount),
    })
  }

  function confirmDelete() {
    if (!deleting) return
    deleteInvoice(deleting.id)
    setList((prev) => prev.filter((i) => i.id !== deleting.id))
    toast.success(`${deleting.id} deleted`)
    setDeleting(null)
  }

  const actions = (inv: Invoice) => (
    <InvoiceActions
      invoice={inv}
      onView={setViewing}
      onMarkPaid={markPaid}
      onDelete={setDeleting}
    />
  )

  return (
    <>
      <Card className="max-md:rounded-none max-md:bg-transparent max-md:py-0 max-md:ring-0">
        <CardHeader className="gap-4 max-md:px-0 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-col gap-1">
            <CardTitle className="max-md:hidden">Invoices</CardTitle>
            <CardDescription>
              {filtered.length} of {list.length}{" "}
              {list.length === 1 ? "invoice" : "invoices"}
            </CardDescription>
          </div>
          <Link
            href="/dashboard/invoices/new"
            className={buttonVariants({ className: "max-md:hidden" })}
          >
            <PlusIcon />
            New invoice
          </Link>
        </CardHeader>

        <CardContent className="flex flex-col gap-4 max-md:px-0">
          <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
            <div className="relative sm:w-64">
              <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search invoice or client…"
                aria-label="Search invoices"
                className="pl-8"
              />
            </div>
            {/* Phones and small tablets: status chips you can swipe through */}
            <div
              role="group"
              aria-label="Filter by status"
              className="-mx-4 flex [scrollbar-width:none] gap-2 overflow-x-auto px-4 pb-1 md:hidden [&::-webkit-scrollbar]:hidden"
            >
              {statusItems.map((t) => (
                <Button
                  key={t.value}
                  type="button"
                  size="sm"
                  variant={tab === t.value ? "default" : "outline"}
                  aria-pressed={tab === t.value}
                  onClick={() => setTab(t.value as Tab)}
                  className={`shrink-0 rounded-full ${tab === t.value ? "bg-foreground text-background hover:bg-foreground/90" : ""}`}
                >
                  {t.value === "all" ? "All" : t.label}
                  <span className="tabular-nums opacity-70">
                    {count(t.value as Tab)}
                  </span>
                </Button>
              ))}
            </div>
            <Select
              items={statusItems}
              value={tab}
              onValueChange={(v) => setTab((v ?? "all") as Tab)}
            >
              <SelectTrigger
                className="w-full max-md:hidden sm:w-40"
                aria-label="Filter by status"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {statusItems.map((t) => (
                  <SelectItem key={t.value} value={t.value}>
                    {t.label}
                    <span className="ml-1.5 text-xs text-muted-foreground tabular-nums">
                      {count(t.value)}
                    </span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <div className="grid grid-cols-2 gap-2 sm:contents">
              <Select
                items={clientItems}
                value={clientId}
                onValueChange={(v) => setClientId(v ?? "all")}
              >
                <SelectTrigger
                  className="w-full sm:w-48"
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
                Clear filters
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
                    ? `No ${tab === "all" ? "" : (tab === "unpaid" ? "unpaid" : statusLabel(tab).toLowerCase()) + " "}invoices match your filters. Try changing or clearing them.`
                    : "Create your first invoice to start tracking payments."}
                </EmptyDescription>
              </EmptyHeader>
              <EmptyContent>
                {hasFilters ? (
                  <Button variant="outline" onClick={clearFilters}>
                    Clear filters
                  </Button>
                ) : (
                  <Link
                    href="/dashboard/invoices/new"
                    className={buttonVariants()}
                  >
                    <PlusIcon />
                    New invoice
                  </Link>
                )}
              </EmptyContent>
            </Empty>
          ) : (
            <>
              {/* Desktop / tablet: table */}
              <div className="hidden lg:block">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Invoice</TableHead>
                      <TableHead>Client</TableHead>
                      <TableHead>Issued</TableHead>
                      <TableHead>Due</TableHead>
                      <TableHead className="text-right">Amount</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="w-10">
                        <span className="sr-only">Actions</span>
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {visible.map((inv) => (
                      <TableRow key={inv.id}>
                        <TableCell className="font-medium tabular-nums">
                          <Link
                            href={`/dashboard/invoices/${inv.id}`}
                            className="hover:underline"
                          >
                            {inv.id}
                          </Link>
                        </TableCell>
                        <TableCell>{getClientName(inv.clientId)}</TableCell>
                        <TableCell>{formatDate(inv.issueDate)}</TableCell>
                        <TableCell>
                          <DueDate inv={inv} />
                        </TableCell>
                        <TableCell className="text-right tabular-nums">
                          {formatINR(inv.amount)}
                        </TableCell>
                        <TableCell>
                          <InvoiceStatusBadge status={inv.status} />
                        </TableCell>
                        <TableCell>{actions(inv)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              {/* Phones and tablets: compact rows. Tap a row to open the invoice. */}
              <ul className="flex flex-col divide-y border-y lg:hidden">
                {visible.map((inv) => (
                  <li key={inv.id} className="flex items-center gap-1">
                    <Link
                      href={`/dashboard/invoices/${inv.id}`}
                      className="flex min-w-0 flex-1 items-center gap-3 py-3 active:bg-muted"
                    >
                      <ClientAvatar name={getClientName(inv.clientId)} />
                      <span className="flex min-w-0 flex-1 flex-col gap-1">
                        <span className="flex items-baseline justify-between gap-3">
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
                        </span>
                        <span className="flex items-center justify-between gap-3 text-xs text-muted-foreground">
                          <span className="truncate tabular-nums">
                            Due <DueDate inv={inv} />
                          </span>
                          <InvoiceStatusDot status={inv.status} />
                        </span>
                      </span>
                    </Link>
                    {actions(inv)}
                  </li>
                ))}
              </ul>

              {filtered.length > PAGE_SIZE && (
                <div className="flex flex-col items-center justify-between gap-3 sm:flex-row">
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
            </>
          )}
        </CardContent>
      </Card>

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
            <AlertDialogTitle>Delete {deleting?.id}?</AlertDialogTitle>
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
