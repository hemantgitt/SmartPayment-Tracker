"use client"

import * as React from "react"
import Link from "next/link"
import { FileTextIcon, FilterXIcon, PlusIcon, SearchIcon } from "lucide-react"
import type { DateRange } from "react-day-picker"
import { toast } from "sonner"

import { InvoiceStatusBadge, statusLabel } from "@/components/invoice-status-badge"
import { InvoiceActions } from "@/components/invoices/invoice-actions"
import { InvoiceViewSheet } from "@/components/invoices/invoice-view-sheet"
import { DateRangeFilter, toISODate } from "@/components/invoices/date-range-filter"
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
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { formatDate, formatINR } from "@/lib/format"
import {
  clients,
  getClientName,
  invoices as initialInvoices,
  type Invoice,
  type InvoiceStatus,
} from "@/lib/mock-data"

type Tab = "all" | InvoiceStatus
const TABS: { value: Tab; label: string }[] = [
  { value: "all", label: "All" },
  { value: "draft", label: "Draft" },
  { value: "sent", label: "Sent" },
  { value: "paid", label: "Paid" },
  { value: "overdue", label: "Overdue" },
]

const clientItems = [
  { value: "all", label: "All clients" },
  ...clients.map((c) => ({ value: c.id, label: c.name })),
]

function DueDate({ inv }: { inv: Invoice }) {
  return (
    <span className={inv.status === "overdue" ? "font-medium text-destructive" : undefined}>
      {formatDate(inv.dueDate)}
    </span>
  )
}

export function InvoicesView() {
  // Newest first.
  const [list, setList] = React.useState<Invoice[]>(() =>
    [...initialInvoices].sort(
      (a, b) => b.issueDate.localeCompare(a.issueDate) || b.id.localeCompare(a.id)
    )
  )
  const [tab, setTab] = React.useState<Tab>("all")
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
    if (q && !`${i.id} ${getClientName(i.clientId)}`.toLowerCase().includes(q)) return false
    return true
  })
  const filtered = tab === "all" ? base : base.filter((i) => i.status === tab)
  const count = (t: Tab) => (t === "all" ? base.length : base.filter((i) => i.status === t).length)

  const hasFilters = tab !== "all" || clientId !== "all" || !!range?.from || !!q
  const clearFilters = () => {
    setTab("all")
    setClientId("all")
    setRange(undefined)
    setQuery("")
  }

  function markPaid(inv: Invoice) {
    setList((prev) => prev.map((i) => (i.id === inv.id ? { ...i, status: "paid" } : i)))
    setViewing(null)
    toast.success(`${inv.id} marked as paid`, { description: formatINR(inv.amount) })
  }

  function confirmDelete() {
    if (!deleting) return
    setList((prev) => prev.filter((i) => i.id !== deleting.id))
    toast.success(`${deleting.id} deleted`)
    setDeleting(null)
  }

  const actions = (inv: Invoice) => (
    <InvoiceActions invoice={inv} onView={setViewing} onMarkPaid={markPaid} onDelete={setDeleting} />
  )

  return (
    <>
      <Card>
        <CardHeader className="gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-col gap-1">
            <CardTitle>Invoices</CardTitle>
            <CardDescription>
              {filtered.length} of {list.length} {list.length === 1 ? "invoice" : "invoices"}
            </CardDescription>
          </div>
          <Link href="/dashboard/invoices/new" className={buttonVariants()}>
            <PlusIcon />
            New invoice
          </Link>
        </CardHeader>

        <CardContent className="flex flex-col gap-4">
          <Tabs value={tab} onValueChange={(v) => setTab(v as Tab)}>
            <div className="-mx-1 overflow-x-auto px-1">
              <TabsList>
                {TABS.map((t) => (
                  <TabsTrigger key={t.value} value={t.value}>
                    {t.label}
                    <span className="ml-1.5 text-xs text-muted-foreground tabular-nums">
                      {count(t.value)}
                    </span>
                  </TabsTrigger>
                ))}
              </TabsList>
            </div>
          </Tabs>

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
            <Select
              items={clientItems}
              value={clientId}
              onValueChange={(v) => setClientId(v ?? "all")}
            >
              <SelectTrigger className="w-full sm:w-48" aria-label="Filter by client">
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
                <EmptyTitle>{hasFilters ? "No matching invoices" : "No invoices yet"}</EmptyTitle>
                <EmptyDescription>
                  {hasFilters
                    ? `No ${tab === "all" ? "" : statusLabel(tab).toLowerCase() + " "}invoices match your filters. Try changing or clearing them.`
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
            <>
              {/* Desktop / tablet: table */}
              <div className="hidden md:block">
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
                    {filtered.map((inv) => (
                      <TableRow key={inv.id}>
                        <TableCell className="font-medium tabular-nums">{inv.id}</TableCell>
                        <TableCell>{getClientName(inv.clientId)}</TableCell>
                        <TableCell>{formatDate(inv.issueDate)}</TableCell>
                        <TableCell>
                          <DueDate inv={inv} />
                        </TableCell>
                        <TableCell className="text-right tabular-nums">{formatINR(inv.amount)}</TableCell>
                        <TableCell>
                          <InvoiceStatusBadge status={inv.status} />
                        </TableCell>
                        <TableCell>{actions(inv)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              {/* Mobile: cards */}
              <ul className="flex flex-col gap-3 md:hidden">
                {filtered.map((inv) => (
                  <li key={inv.id}>
                    <Card size="sm" className="shadow-xs">
                      <CardHeader className="flex-row items-start justify-between gap-2">
                        <div className="min-w-0">
                          <CardTitle className="tabular-nums">{inv.id}</CardTitle>
                          <CardDescription className="truncate">
                            {getClientName(inv.clientId)}
                          </CardDescription>
                        </div>
                        {actions(inv)}
                      </CardHeader>
                      <CardContent>
                        <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
                          <div>
                            <dt className="text-xs text-muted-foreground">Amount</dt>
                            <dd className="font-medium tabular-nums">{formatINR(inv.amount)}</dd>
                          </div>
                          <div>
                            <dt className="text-xs text-muted-foreground">Status</dt>
                            <dd>
                              <InvoiceStatusBadge status={inv.status} />
                            </dd>
                          </div>
                          <div>
                            <dt className="text-xs text-muted-foreground">Issued</dt>
                            <dd>{formatDate(inv.issueDate)}</dd>
                          </div>
                          <div>
                            <dt className="text-xs text-muted-foreground">Due</dt>
                            <dd>
                              <DueDate inv={inv} />
                            </dd>
                          </div>
                        </dl>
                      </CardContent>
                    </Card>
                  </li>
                ))}
              </ul>
            </>
          )}
        </CardContent>
      </Card>

      <InvoiceViewSheet invoice={viewing} onClose={() => setViewing(null)} onMarkPaid={markPaid} />

      <AlertDialog open={!!deleting} onOpenChange={(o) => !o && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {deleting?.id}?</AlertDialogTitle>
            <AlertDialogDescription>
              This permanently removes the {deleting ? formatINR(deleting.amount) : ""} invoice for{" "}
              {deleting ? getClientName(deleting.clientId) : ""} and can&apos;t be undone.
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
