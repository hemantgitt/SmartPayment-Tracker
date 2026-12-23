"use client"

import * as React from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import {
  CheckCircle2Icon,
  CircleCheckIcon,
  DownloadIcon,
  FileTextIcon,
  MessageCircleIcon,
  MoreHorizontalIcon,
  PencilIcon,
  PlusIcon,
  SearchIcon,
  Share2Icon,
  SlidersHorizontalIcon,
  Trash2Icon,
} from "lucide-react"
import type { DateRange } from "react-day-picker"
import { toast } from "sonner"

import { ClientAvatar } from "@/components/client-avatar"
import { useData } from "@/components/data-provider"
import { daysFromToday } from "@/components/dashboard/shared"
import { DateRangeFilter, toISODate } from "@/components/invoices/date-range-filter"
import { canDelete, canMarkPaid } from "@/components/invoices/invoice-actions"
import { useMarkPaid } from "@/components/invoices/use-mark-paid"
import {
  ResponsiveSheet,
  ResponsiveSheetDescription,
  ResponsiveSheetFooter,
  ResponsiveSheetHeader,
  ResponsiveSheetTitle,
} from "@/components/responsive-sheet"
import { Button, buttonVariants } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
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
import { formatDate, formatINR } from "@/lib/format"
import type { Invoice, InvoiceStatus } from "@/lib/types"
import { cn, titleCase } from "@/lib/utils"

export type MobileTab = "all" | "unpaid" | InvoiceStatus

const CHIPS: { value: MobileTab; label: string }[] = [
  { value: "all", label: "All" },
  { value: "sent", label: "Pending" },
  { value: "overdue", label: "Overdue" },
  { value: "paid", label: "Paid" },
  { value: "draft", label: "Draft" },
]

/** The one timing line: "Paid on 23 Dec", "Due in 30 days", "5 days overdue". */
function timing(inv: Invoice): { text: string; tone: string } {
  const days = (n: number) => `${n} ${n === 1 ? "day" : "days"}`
  if (inv.status === "draft") return { text: "Draft", tone: "text-muted-foreground" }
  if (inv.status === "paid")
    return {
      text: inv.paidDate
        ? `Paid on ${new Date(inv.paidDate + "T00:00:00").toLocaleDateString("en-IN", { day: "numeric", month: "short" })}`
        : "Paid",
      tone: "text-success",
    }
  const d = daysFromToday(inv.dueDate)
  if (inv.status === "overdue" || d < 0)
    return { text: `${days(Math.max(1, -d))} overdue`, tone: "text-destructive" }
  return { text: d === 0 ? "Due today" : `Due in ${days(d)}`, tone: "text-muted-foreground" }
}

const monthKey = (inv: Invoice) => inv.issueDate.slice(0, 7)
const monthLabel = (key: string) => {
  const [y, m] = key.split("-").map(Number)
  return new Date(y, m - 1, 1).toLocaleDateString("en-IN", { month: "long", year: "numeric" })
}
// Inside a month: overdue, then pending, then drafts, then paid.
const RANK: Record<string, number> = { overdue: 0, sent: 1, draft: 2, paid: 3 }

const PAGE = 20

export function InvoicesMobile({
  initialTab,
  onDelete,
}: {
  initialTab: MobileTab
  onDelete: (inv: Invoice) => void
}) {
  const router = useRouter()
  const { invoices: list, clients, getClient, getClientName, business } = useData()
  const markPaid = useMarkPaid()

  const [tab, setTab] = React.useState<MobileTab>(initialTab)
  const [query, setQuery] = React.useState("")
  const [clientId, setClientId] = React.useState("all")
  const [range, setRange] = React.useState<DateRange | undefined>()
  const [sheetOpen, setSheetOpen] = React.useState(false)
  const [dClient, setDClient] = React.useState("all")
  const [dRange, setDRange] = React.useState<DateRange | undefined>()
  const [limit, setLimit] = React.useState(PAGE)

  const q = query.trim().toLowerCase()
  const from = range?.from ? toISODate(range.from) : null
  const to = range?.from ? toISODate(range.to ?? range.from) : null
  const activeFilters = (clientId !== "all" ? 1 : 0) + (range?.from ? 1 : 0)

  const base = list.filter((i) => {
    if (clientId !== "all" && i.clientId !== clientId) return false
    if (from && to && (i.issueDate < from || i.issueDate > to)) return false
    if (q && !`${i.id} ${getClientName(i.clientId)}`.toLowerCase().includes(q)) return false
    return true
  })
  const matches = (i: Invoice, t: MobileTab) =>
    t === "all" ||
    (t === "unpaid" ? i.status === "sent" || i.status === "overdue" : i.status === t)
  const filtered = base.filter((i) => matches(i, tab))
  const count = (t: MobileTab) => base.filter((i) => matches(i, t)).length

  // Summary is over every invoice, not the filtered ones.
  const outstanding = list.filter((i) => i.status === "sent" || i.status === "overdue")
  const overdue = list.filter((i) => i.status === "overdue")
  const sum = (l: Invoice[]) => l.reduce((n, i) => n + i.amount, 0)

  // Newest month first; unpaid first inside each month.
  const sorted = [...filtered].sort(
    (a, b) =>
      monthKey(b).localeCompare(monthKey(a)) ||
      (RANK[a.status] ?? 9) - (RANK[b.status] ?? 9) ||
      b.issueDate.localeCompare(a.issueDate) ||
      b.id.localeCompare(a.id)
  )
  const shown = sorted.slice(0, limit)
  const groups: { key: string; items: Invoice[] }[] = []
  for (const inv of shown) {
    const last = groups[groups.length - 1]
    if (last && last.key === monthKey(inv)) last.items.push(inv)
    else groups.push({ key: monthKey(inv), items: [inv] })
  }

  const hasFilters = tab !== "all" || activeFilters > 0 || !!q
  const reset = () => {
    setTab("all")
    setQuery("")
    setClientId("all")
    setRange(undefined)
  }

  function openSheet() {
    setDClient(clientId)
    setDRange(range)
    setSheetOpen(true)
  }

  async function share(inv: Invoice) {
    const url = `${window.location.origin}/invoice/${inv.publicId}`
    const name = titleCase(getClientName(inv.clientId))
    try {
      if (navigator.share) {
        await navigator.share({ title: `Invoice ${inv.id}`, text: `Invoice ${inv.id} for ${name}`, url })
        return
      }
      await navigator.clipboard.writeText(url)
      toast.success("Client link copied", { description: url })
    } catch (e) {
      if ((e as Error).name !== "AbortError") toast.error("Couldn't share the link", { description: url })
    }
  }

  const remindHref = (inv: Invoice) => {
    const c = getClient(inv.clientId)
    if (!c) return null
    const late = inv.status === "overdue"
    const msg = `Hi ${titleCase(c.name)}, a friendly reminder: invoice ${inv.id} for ${formatINR(inv.amount)} ${late ? "was due on" : "is due on"} ${formatDate(inv.dueDate)}. Please pay at your earliest convenience. Thank you! - ${business.name}`
    return `https://wa.me/91${c.phone}?text=${encodeURIComponent(msg)}`
  }

  return (
    <div className="flex flex-col gap-4 pb-4 md:hidden">
      {/* One compact summary card */}
      <button
        type="button"
        aria-pressed={tab === "unpaid"}
        onClick={() => setTab(tab === "unpaid" ? "all" : "unpaid")}
        className={cn(
          "flex min-h-20 w-full flex-col gap-1 rounded-2xl bg-card p-4 text-left shadow-sm ring-1 motion-safe:transition-transform motion-safe:active:scale-[0.99]",
          tab === "unpaid" ? "ring-2 ring-primary" : "ring-foreground/5"
        )}
      >
        <span className="flex items-baseline gap-2">
          <span className="text-2xl font-semibold tracking-tight tabular-nums">
            {formatINR(sum(outstanding))}
          </span>
          <span className="text-sm text-muted-foreground">outstanding</span>
        </span>
        {overdue.length > 0 ? (
          <span className="text-sm font-medium text-destructive tabular-nums">
            {formatINR(sum(overdue))} overdue · {overdue.length}{" "}
            {overdue.length === 1 ? "invoice" : "invoices"}
          </span>
        ) : (
          <span className="flex items-center gap-1.5 text-sm font-medium text-success">
            <CircleCheckIcon className="size-4" />
            All clear
          </span>
        )}
      </button>

      {/* Search + filter */}
      <div className="flex gap-2">
        <div className="relative flex-1">
          <SearchIcon className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search invoice or client…"
            aria-label="Search invoices"
            enterKeyHint="search"
            className="h-11 rounded-full pl-10 text-base"
          />
        </div>
        <Button
          type="button"
          variant="outline"
          size="icon"
          aria-label="Filters"
          onClick={openSheet}
          className="relative size-11 shrink-0 rounded-full"
        >
          <SlidersHorizontalIcon />
          {activeFilters > 0 && (
            <span className="absolute -top-1 -right-1 flex size-5 items-center justify-center rounded-full bg-primary text-[11px] font-semibold text-primary-foreground">
              {activeFilters}
            </span>
          )}
        </Button>
      </div>

      {/* Status chips with counts */}
      <div
        role="group"
        aria-label="Filter by status"
        className="-mx-4 flex [scrollbar-width:none] gap-2 overflow-x-auto px-4 [&::-webkit-scrollbar]:hidden"
      >
        {CHIPS.map((c) => (
          <button
            key={c.value}
            type="button"
            aria-pressed={tab === c.value}
            onClick={() => setTab(c.value)}
            className={cn(
              "flex h-11 shrink-0 items-center gap-1.5 rounded-full border px-4 text-sm font-medium motion-safe:transition-colors",
              tab === c.value
                ? "border-transparent bg-foreground text-background"
                : "bg-card text-muted-foreground"
            )}
          >
            {c.label}
            <span className="text-xs tabular-nums opacity-70">{count(c.value)}</span>
          </button>
        ))}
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
                ? "Nothing matches these filters. Try changing or clearing them."
                : "Create your first invoice to start tracking payments."}
            </EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            {hasFilters ? (
              <Button variant="outline" className="h-11 rounded-full" onClick={reset}>
                Clear filters
              </Button>
            ) : (
              <Link
                href="/dashboard/invoices/new"
                className={buttonVariants({ className: "h-11 rounded-full" })}
              >
                <PlusIcon />
                New invoice
              </Link>
            )}
          </EmptyContent>
        </Empty>
      ) : (
        <div className="flex flex-col gap-5">
          {groups.map((g) => (
            <section key={g.key} aria-label={monthLabel(g.key)} className="flex flex-col gap-2.5">
              <h2 className="px-1 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                {monthLabel(g.key)}
              </h2>
              <ul className="flex flex-col gap-2.5">
                {g.items.map((inv) => {
                  const name = titleCase(getClientName(inv.clientId))
                  const t = timing(inv)
                  const remind = canMarkPaid(inv) ? remindHref(inv) : null
                  return (
                    <li key={inv.id} className="rounded-2xl bg-card shadow-sm ring-1 ring-foreground/5">
                      <div className="flex items-center gap-1 pr-1">
                        <Link
                          href={`/dashboard/invoices/${inv.id}`}
                          className="flex min-h-14 min-w-0 flex-1 items-center gap-3 rounded-2xl p-3 active:bg-muted motion-safe:transition-colors"
                        >
                          <ClientAvatar name={name} className="size-11 shrink-0" />
                          <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                            <span className="flex items-start justify-between gap-3">
                              <span className="font-semibold break-words">{name}</span>
                              <span className="shrink-0 font-semibold tabular-nums">
                                {formatINR(inv.amount)}
                              </span>
                            </span>
                            <span className="flex flex-wrap items-center gap-x-1.5 text-xs tabular-nums">
                              <span className="text-muted-foreground">{inv.id}</span>
                              <span className="text-muted-foreground">·</span>
                              <span className={cn("font-medium", t.tone)}>{t.text}</span>
                            </span>
                          </span>
                        </Link>
                        <InvoiceMenu
                          inv={inv}
                          onMarkPaid={() => markPaid(inv)}
                          onShare={() => share(inv)}
                          onPdf={() => router.push(`/dashboard/invoices/${inv.id}?print=1`)}
                          onEdit={() => router.push(`/dashboard/invoices/${inv.id}/edit`)}
                          onDelete={() => onDelete(inv)}
                        />
                      </div>
                      {remind && (
                        <div className="px-3 pb-3">
                          <a
                            href={remind}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex h-11 w-full items-center justify-center gap-2 rounded-full bg-success/15 text-sm font-medium text-success motion-safe:transition-colors active:bg-success/25"
                          >
                            <MessageCircleIcon className="size-4" />
                            Remind on WhatsApp
                          </a>
                        </div>
                      )}
                    </li>
                  )
                })}
              </ul>
            </section>
          ))}
          {sorted.length > shown.length && (
            <Button
              variant="outline"
              className="h-11 rounded-full"
              onClick={() => setLimit((n) => n + PAGE)}
            >
              Show more ({sorted.length - shown.length} left)
            </Button>
          )}
        </div>
      )}

      {/* Filter sheet */}
      <ResponsiveSheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <ResponsiveSheetHeader className="max-md:pb-2">
          <ResponsiveSheetTitle>Filters</ResponsiveSheetTitle>
          <ResponsiveSheetDescription className="max-md:mt-1">
            Narrow the list by client or issue date.
          </ResponsiveSheetDescription>
        </ResponsiveSheetHeader>
        <div className="flex flex-col gap-5 px-4 pt-3 pb-4">
          <div className="flex flex-col gap-2">
            <span className="text-sm font-medium">Client</span>
            <Select
              items={[
                { value: "all", label: "All clients" },
                ...clients.map((c) => ({ value: c.id, label: titleCase(c.name) })),
              ]}
              value={dClient}
              onValueChange={(v) => setDClient(v ?? "all")}
            >
              <SelectTrigger className="h-11 w-full rounded-xl text-base" aria-label="Filter by client">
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
          </div>
          <div className="flex flex-col gap-2">
            <span className="text-sm font-medium">Issue date</span>
            <DateRangeFilter value={dRange} onChange={setDRange} />
          </div>
        </div>
        <ResponsiveSheetFooter>
          <Button
            className="h-12 rounded-full text-base"
            onClick={() => {
              setClientId(dClient)
              setRange(dRange)
              setSheetOpen(false)
            }}
          >
            Apply
          </Button>
          <Button
            variant="outline"
            className="h-12 rounded-full text-base"
            onClick={() => {
              setDClient("all")
              setDRange(undefined)
              setClientId("all")
              setRange(undefined)
              setSheetOpen(false)
            }}
          >
            Reset
          </Button>
        </ResponsiveSheetFooter>
      </ResponsiveSheet>
    </div>
  )
}

function InvoiceMenu({
  inv,
  onMarkPaid,
  onShare,
  onPdf,
  onEdit,
  onDelete,
}: {
  inv: Invoice
  onMarkPaid: () => void
  onShare: () => void
  onPdf: () => void
  onEdit: () => void
  onDelete: () => void
}) {
  const item = "min-h-11"
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={<Button variant="ghost" size="icon" className="size-11 shrink-0 rounded-full" />}
      >
        <MoreHorizontalIcon />
        <span className="sr-only">Actions for {inv.id}</span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-48">
        {canMarkPaid(inv) && (
          <DropdownMenuItem className={item} onClick={onMarkPaid}>
            <CheckCircle2Icon />
            Mark as paid
          </DropdownMenuItem>
        )}
        {inv.status !== "draft" && (
          <DropdownMenuItem className={item} onClick={onShare}>
            <Share2Icon />
            Share
          </DropdownMenuItem>
        )}
        <DropdownMenuItem className={item} onClick={onPdf}>
          <DownloadIcon />
          PDF
        </DropdownMenuItem>
        {inv.status !== "paid" && (
          <DropdownMenuItem className={item} onClick={onEdit}>
            <PencilIcon />
            Edit
          </DropdownMenuItem>
        )}
        {canDelete(inv) && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem variant="destructive" className={item} onClick={onDelete}>
              <Trash2Icon />
              Delete
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
