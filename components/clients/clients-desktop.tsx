"use client"

import * as React from "react"
import Link from "next/link"
import {
  AlertTriangleIcon,
  DownloadIcon,
  FilePlus2Icon,
  PencilIcon,
  PlusIcon,
  SearchIcon,
  SearchXIcon,
  UsersIcon,
  WalletIcon,
} from "lucide-react"

import { ClientActions } from "@/components/clients/client-actions"
import { ClientAvatar } from "@/components/client-avatar"
import { useData } from "@/components/data-provider"
import { InvoiceStatusPill } from "@/components/invoice-status-badge"
import {
  ResponsiveSheet,
  ResponsiveSheetDescription,
  ResponsiveSheetHeader,
  ResponsiveSheetTitle,
} from "@/components/responsive-sheet"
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
import { formatPhone } from "@/lib/client-validation"
import { formatDate, formatINR } from "@/lib/format"
import type { Client } from "@/lib/types"
import { cn, titleCase } from "@/lib/utils"

type Row = Client & { saving?: boolean }

const csv = (v: string | number) => {
  const s = String(v)
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

/** "—" instead of ₹0. */
const money = (n: number) => (n > 0 ? formatINR(n) : "—")

function HoverAction({
  label,
  children,
  ...props
}: { label: string; children: React.ReactNode } & (
  | { href: string; onClick?: never }
  | { onClick: () => void; href?: never }
)) {
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          props.href ? (
            <Button variant="ghost" size="icon-sm" aria-label={label} nativeButton={false} render={<Link href={props.href} />} />
          ) : (
            <Button variant="ghost" size="icon-sm" aria-label={label} onClick={props.onClick} />
          )
        }
      >
        {children}
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  )
}

export function ClientsDesktop({
  list,
  pendingOf,
  onAdd,
  onEdit,
  onDelete,
}: {
  list: Row[]
  pendingOf: (id: string) => number
  onAdd: () => void
  onEdit: (c: Client) => void
  onDelete: (c: Client) => void
}) {
  const { invoices } = useData()
  const [query, setQuery] = React.useState("")
  const [filter, setFilter] = React.useState<"all" | "dues">("all")
  const [open, setOpen] = React.useState<Client | null>(null)

  // Billed = everything issued to the client (drafts aren't billed yet).
  const billedOf = React.useMemo(() => {
    const t: Record<string, number> = {}
    for (const i of invoices) if (i.status !== "draft") t[i.clientId] = (t[i.clientId] ?? 0) + i.amount
    return t
  }, [invoices])

  const withDues = list.filter((c) => pendingOf(c.id) > 0)
  const totalPending = withDues.reduce((t, c) => t + pendingOf(c.id), 0)

  const q = query.trim().toLowerCase()
  const rows = list.filter((c) => {
    if (filter === "dues" && pendingOf(c.id) === 0) return false
    return !q || [c.name, c.email, c.phone, c.gstin, c.state].some((f) => f.toLowerCase().includes(q))
  })

  function exportCsv() {
    const head = ["Name", "Email", "Phone", "State", "GSTIN", "Billed (INR)", "Pending (INR)"]
    const body = [
      head,
      ...rows.map((c) => [titleCase(c.name), c.email, formatPhone(c.phone), c.state, c.gstin, billedOf[c.id] ?? 0, pendingOf(c.id)]),
    ]
      .map((r) => r.map(csv).join(","))
      .join("\n")
    const url = URL.createObjectURL(new Blob(["\ufeff" + body], { type: "text/csv;charset=utf-8" }))
    const a = document.createElement("a")
    a.href = url
    a.download = "clients.csv"
    a.click()
    URL.revokeObjectURL(url)
  }

  const cards = [
    { label: "Total clients", icon: UsersIcon, cls: "bg-muted text-muted-foreground", value: String(list.length), sub: list.length === 1 ? "client" : "clients" },
    { label: "With pending dues", icon: AlertTriangleIcon, cls: "bg-warning/10 text-warning", value: String(withDues.length), sub: withDues.length === 1 ? "client owes you" : "clients owe you" },
    { label: "Total pending", icon: WalletIcon, cls: "bg-warning/10 text-warning", value: money(totalPending), sub: "across unpaid invoices" },
  ]

  const detail = open ? list.find((c) => c.id === open.id) ?? open : null
  const detailInvoices = detail
    ? invoices
        .filter((i) => i.clientId === detail.id)
        .sort((a, b) => b.issueDate.localeCompare(a.issueDate) || b.id.localeCompare(a.id))
    : []

  return (
    <div className="flex flex-col gap-4 max-lg:hidden">
      {/* Title row: same as Invoices */}
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-baseline gap-3">
          <h1 className="hidden text-2xl font-semibold tracking-tight xl:block">Clients</h1>
          <span className="text-sm text-muted-foreground tabular-nums">
            {list.length} {list.length === 1 ? "client" : "clients"}
          </span>
        </div>
        <Button onClick={onAdd}>
          <PlusIcon />
          Add client
        </Button>
      </div>

      <div className="grid grid-cols-3 gap-3">
        {cards.map((c) => (
          <div key={c.label} className="flex items-center gap-3 rounded-xl border bg-card p-3">
            <span className={cn("flex size-9 shrink-0 items-center justify-center rounded-lg", c.cls)}>
              <c.icon className="size-4" />
            </span>
            <span className="min-w-0">
              <span className="block text-xs text-muted-foreground">{c.label}</span>
              <span className="block text-lg leading-tight font-semibold tabular-nums">{c.value}</span>
              <span className="block text-xs text-muted-foreground">{c.sub}</span>
            </span>
          </div>
        ))}
      </div>

      <section className="overflow-hidden rounded-xl border bg-card">
        <div className="flex flex-wrap items-center gap-2 border-b p-3">
          <div className="relative w-72">
            <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search clients…"
              aria-label="Search clients"
              className="pl-8"
            />
          </div>
          <div className="ml-auto flex items-center gap-2">
            <Select
              items={[
                { value: "all", label: "All clients" },
                { value: "dues", label: "Has dues" },
              ]}
              value={filter}
              onValueChange={(v) => setFilter((v ?? "all") as "all" | "dues")}
            >
              <SelectTrigger className="w-40" aria-label="Filter clients">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All clients</SelectItem>
                <SelectItem value="dues">Has dues</SelectItem>
              </SelectContent>
            </Select>
            <Button variant="outline" onClick={exportCsv} disabled={rows.length === 0}>
              <DownloadIcon /> Export CSV
            </Button>
          </div>
        </div>

        {list.length === 0 ? (
          <Empty className="m-6 border border-dashed">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <UsersIcon />
              </EmptyMedia>
              <EmptyTitle>No clients yet</EmptyTitle>
              <EmptyDescription>Add your first client to start creating invoices for them.</EmptyDescription>
            </EmptyHeader>
            <EmptyContent>
              <Button onClick={onAdd}>
                <PlusIcon /> Add client
              </Button>
            </EmptyContent>
          </Empty>
        ) : rows.length === 0 ? (
          <Empty className="m-6 border border-dashed">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <SearchXIcon />
              </EmptyMedia>
              <EmptyTitle>No matching clients</EmptyTitle>
              <EmptyDescription>Try a different name, GSTIN or state, or clear the filter.</EmptyDescription>
            </EmptyHeader>
            <EmptyContent>
              <Button
                variant="outline"
                onClick={() => {
                  setQuery("")
                  setFilter("all")
                }}
              >
                Clear search
              </Button>
            </EmptyContent>
          </Empty>
        ) : (
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/40 hover:bg-muted/40">
                <TableHead className="pl-4">Client</TableHead>
                <TableHead>Phone</TableHead>
                <TableHead>State</TableHead>
                <TableHead className="text-right">Billed</TableHead>
                <TableHead className="text-right">Pending</TableHead>
                <TableHead className="w-36 pr-3">
                  <span className="sr-only">Actions</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((c) => {
                const owed = pendingOf(c.id)
                const name = titleCase(c.name)
                return (
                  <TableRow
                    key={c.id}
                    onClick={() => setOpen(c)}
                    className={cn(
                      "group/row cursor-pointer hover:bg-muted/50",
                      c.saving && "pointer-events-none animate-pulse opacity-60"
                    )}
                  >
                    <TableCell className="py-2 pl-4">
                      <div className="flex items-center gap-3">
                        <ClientAvatar name={name} className="size-9 text-xs" />
                        <span className="flex min-w-0 flex-col">
                          <span className="font-medium">{name}</span>
                          <span className="text-xs text-muted-foreground">{c.email}</span>
                          {c.gstin && <span className="font-mono text-xs text-muted-foreground">GSTIN {c.gstin}</span>}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell className="py-2 tabular-nums">{formatPhone(c.phone)}</TableCell>
                    <TableCell className="py-2">{c.state}</TableCell>
                    <TableCell className="py-2 text-right tabular-nums">
                      {(billedOf[c.id] ?? 0) > 0 ? formatINR(billedOf[c.id]) : <span className="text-muted-foreground">—</span>}
                    </TableCell>
                    <TableCell className="py-2 text-right">
                      {owed > 0 ? (
                        <span className="inline-flex rounded-full bg-warning/10 px-2.5 py-0.5 text-sm font-medium text-warning tabular-nums">
                          {formatINR(owed)}
                        </span>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </TableCell>
                    <TableCell className="py-2 pr-3" onClick={(e) => e.stopPropagation()}>
                      <div className="flex items-center justify-end gap-0.5">
                        <div className="flex items-center opacity-0 transition-opacity group-focus-within/row:opacity-100 group-hover/row:opacity-100">
                          <HoverAction label="New invoice" href={`/dashboard/invoices/new?client=${c.id}`}>
                            <FilePlus2Icon />
                          </HoverAction>
                          <HoverAction label="Edit" onClick={() => onEdit(c)}>
                            <PencilIcon />
                          </HoverAction>
                        </div>
                        <ClientActions client={c} onEdit={onEdit} onDelete={onDelete} />
                      </div>
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        )}
      </section>

      {/* Client details with their invoices */}
      <ResponsiveSheet open={!!detail} onOpenChange={(o) => !o && setOpen(null)}>
        {detail && (
          <>
            <ResponsiveSheetHeader>
              <div className="flex items-center gap-3">
                <ClientAvatar name={titleCase(detail.name)} className="size-12" />
                <div className="min-w-0">
                  <ResponsiveSheetTitle>{titleCase(detail.name)}</ResponsiveSheetTitle>
                  <ResponsiveSheetDescription>{detail.email}</ResponsiveSheetDescription>
                </div>
              </div>
            </ResponsiveSheetHeader>
            <div className="flex flex-1 flex-col gap-5 overflow-y-auto px-4 pb-4">
              <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
                <div>
                  <dt className="text-xs text-muted-foreground">Phone</dt>
                  <dd className="tabular-nums">{formatPhone(detail.phone)}</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">State</dt>
                  <dd>{detail.state}</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">GSTIN</dt>
                  <dd className="font-mono text-xs">{detail.gstin || "Unregistered"}</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Billed · Pending</dt>
                  <dd className="tabular-nums">
                    {money(billedOf[detail.id] ?? 0)} ·{" "}
                    <span className={pendingOf(detail.id) > 0 ? "font-medium text-warning" : ""}>
                      {money(pendingOf(detail.id))}
                    </span>
                  </dd>
                </div>
              </dl>

              <div className="flex gap-2">
                <Link
                  href={`/dashboard/invoices/new?client=${detail.id}`}
                  className={buttonVariants({ className: "flex-1" })}
                >
                  <FilePlus2Icon /> New invoice
                </Link>
                <Button
                  variant="outline"
                  className="flex-1"
                  onClick={() => {
                    setOpen(null)
                    onEdit(detail)
                  }}
                >
                  <PencilIcon /> Edit
                </Button>
              </div>

              <div>
                <h3 className="mb-2 text-sm font-medium">
                  Invoices <span className="text-muted-foreground tabular-nums">({detailInvoices.length})</span>
                </h3>
                {detailInvoices.length === 0 ? (
                  <p className="rounded-xl border border-dashed py-8 text-center text-sm text-muted-foreground">
                    No invoices for this client yet.
                  </p>
                ) : (
                  <ul className="flex flex-col divide-y rounded-xl border">
                    {detailInvoices.map((inv) => (
                      <li key={inv.id}>
                        <Link
                          href={`/dashboard/invoices/${inv.id}`}
                          className="flex items-center justify-between gap-3 px-3 py-2.5 transition-colors hover:bg-muted/50"
                        >
                          <span className="min-w-0">
                            <span className="block text-sm font-medium tabular-nums">{inv.id}</span>
                            <span className="text-xs text-muted-foreground">{formatDate(inv.issueDate)}</span>
                          </span>
                          <span className="flex items-center gap-3">
                            <span className="text-sm font-semibold tabular-nums">{formatINR(inv.amount)}</span>
                            <InvoiceStatusPill status={inv.status} />
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </>
        )}
      </ResponsiveSheet>
    </div>
  )
}
