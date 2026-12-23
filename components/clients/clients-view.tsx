"use client"

import * as React from "react"
import { MessageCircleIcon, PlusIcon, SearchIcon, SearchXIcon, UsersIcon } from "lucide-react"
import { toast } from "sonner"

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
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { ClientAvatar } from "@/components/client-avatar"
import { ClientCardMenu } from "@/components/clients/client-card-menu"
import { ClientActions } from "@/components/clients/client-actions"
import { ClientFormSheet } from "@/components/clients/client-form-sheet"
import { formatPhone, type ClientFormValues } from "@/lib/client-validation"
import { formatINR } from "@/lib/format"
import {
  createClientAction,
  deleteClientAction,
  updateClientAction,
} from "@/app/actions/clients"
import { useData } from "@/components/data-provider"
import type { Client } from "@/lib/types"
import { titleCase } from "@/lib/utils"

function Pending({ amount }: { amount: number }) {
  return amount > 0 ? (
    <Badge variant="secondary" className="tabular-nums">
      {formatINR(amount)}
    </Badge>
  ) : (
    <span className="text-muted-foreground tabular-nums">{formatINR(0)}</span>
  )
}

/** A row that is still being saved shows as a pulsing placeholder until the server answers. */
type Row = Client & { saving?: boolean }
type Change =
  | { type: "add"; client: Row }
  | { type: "edit"; id: string; values: ClientFormValues }
  | { type: "delete"; id: string }

export function ClientsView() {
  // Clients and invoices are already loaded by the app layout, so this page needs no database round trip.
  const { clients: saved, invoices, business } = useData()
  const [saving, startSaving] = React.useTransition()
  // What each client still owes: sent + overdue invoices.
  const pending = React.useMemo(() => {
    const totals: Record<string, number> = {}
    for (const i of invoices)
      if (i.status === "sent" || i.status === "overdue")
        totals[i.clientId] = (totals[i.clientId] ?? 0) + i.amount
    return totals
  }, [invoices])
  const getClientPending = (id: string) => pending[id] ?? 0
  // Changes show up in the list straight away and settle when the server (and fresh data) comes back.
  const [list, applyChange] = React.useOptimistic<Row[], Change>(saved, (rows, c) => {
    if (c.type === "add") return [c.client, ...rows]
    if (c.type === "edit")
      return rows.map((r) => (r.id === c.id ? { ...r, ...c.values, saving: true } : r))
    return rows.filter((r) => r.id !== c.id)
  })
  const [query, setQuery] = React.useState("")
  const [chip, setChip] = React.useState<"all" | "pending" | "clear">("all")
  const [sheetOpen, setSheetOpen] = React.useState(false)
  const [editing, setEditing] = React.useState<Client | null>(null)
  const [deleting, setDeleting] = React.useState<Client | null>(null)

  const q = query.trim().toLowerCase()
  const filtered = q
    ? list.filter((c) =>
        [c.name, c.email, c.phone, c.gstin, c.state].some((f) =>
          f.toLowerCase().includes(q)
        )
      )
    : list

  // Phones: pending clients first, then a status chip on top of the search.
  const pendingClients = list.filter((c) => (pending[c.id] ?? 0) > 0)
  const pendingTotal = pendingClients.reduce((n, c) => n + (pending[c.id] ?? 0), 0)
  const mobileList = [...filtered]
    .filter((c) => {
      const p = pending[c.id] ?? 0
      return chip === "all" || (chip === "pending" ? p > 0 : p === 0)
    })
    .sort(
      (a, b) =>
        (pending[b.id] ?? 0) - (pending[a.id] ?? 0) || a.name.localeCompare(b.name)
    )
  const chips = [
    { value: "all", label: "All", n: list.length },
    { value: "pending", label: "Pending", n: pendingClients.length },
    { value: "clear", label: "All clear", n: list.length - pendingClients.length },
  ] as const
  const remindHref = (c: Client, amount: number) =>
    `https://wa.me/91${c.phone}?text=${encodeURIComponent(
      `Hi ${titleCase(c.name)}, a friendly reminder: ${formatINR(amount)} is pending with ${business.name}. Please pay at your earliest convenience. Thank you!`
    )}`

  const openAdd = () => {
    setEditing(null)
    setSheetOpen(true)
  }
  const openEdit = (c: Client) => {
    setEditing(c)
    setSheetOpen(true)
  }

  function handleSubmit(values: ClientFormValues) {
    const target = editing
    setSheetOpen(false)
    startSaving(async () => {
      if (target) applyChange({ type: "edit", id: target.id, values })
      else applyChange({ type: "add", client: { id: "pending", ...values, saving: true } })
      const tid = toast.loading(target ? "Saving changes…" : "Adding client…")
      const res = target
        ? await updateClientAction(target.id, values)
        : await createClientAction(values)
      if (!res.ok) {
        toast.error(res.error, { id: tid })
        return
      }
      if (target) toast.success(`${values.name} updated`, { id: tid })
      else
        toast.success(`${values.name} added`, {
          id: tid,
          description: "You can now invoice this client.",
        })
    })
  }

  function confirmDelete() {
    if (!deleting) return
    const target = deleting
    setDeleting(null)
    startSaving(async () => {
      applyChange({ type: "delete", id: target.id })
      const tid = toast.loading(`Deleting ${target.name}…`)
      const res = await deleteClientAction(target.id)
      if (!res.ok) toast.error(res.error, { id: tid })
      else toast.success(`${target.name} deleted`, { id: tid })
    })
  }

  const deletingPending = deleting ? getClientPending(deleting.id) : 0

  return (
    <>
      <Card className="max-md:rounded-none max-md:bg-transparent max-md:py-0 max-md:ring-0">
        <CardHeader className="gap-4 max-md:px-0 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-col gap-1">
            <CardTitle className="max-md:hidden">Clients</CardTitle>
            <CardDescription>
              {list.length} {list.length === 1 ? "client" : "clients"}
            </CardDescription>
          </div>
          <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center">
            <div className="flex gap-2">
            <div className="relative flex-1 sm:w-64 sm:flex-none">
              <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search clients…"
                aria-label="Search clients"
                className="pl-8 max-md:h-11 max-md:rounded-full max-md:pl-9"
              />
            </div>
            <Button
              className="h-11 shrink-0 rounded-full px-4 text-base md:hidden"
              onClick={openAdd}
            >
              <PlusIcon />
              Add
            </Button>
            </div>
            <Button onClick={openAdd} className="max-md:hidden">
              <PlusIcon />
              Add client
            </Button>
          </div>
        </CardHeader>

        <CardContent className="max-md:px-0">
          {list.length === 0 ? (
            <Empty className="border border-dashed">
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <UsersIcon />
                </EmptyMedia>
                <EmptyTitle>No clients yet</EmptyTitle>
                <EmptyDescription>
                  Add your first client to start creating invoices for them.
                </EmptyDescription>
              </EmptyHeader>
              <EmptyContent>
                <Button onClick={openAdd}>
                  <PlusIcon />
                  Add client
                </Button>
              </EmptyContent>
            </Empty>
          ) : filtered.length === 0 ? (
            <Empty className="border border-dashed">
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <SearchXIcon />
                </EmptyMedia>
                <EmptyTitle>No matching clients</EmptyTitle>
                <EmptyDescription>
                  Nothing matches &ldquo;{query.trim()}&rdquo;. Try a different
                  name, GSTIN or state.
                </EmptyDescription>
              </EmptyHeader>
              <EmptyContent>
                <Button variant="outline" onClick={() => setQuery("")}>
                  Clear search
                </Button>
              </EmptyContent>
            </Empty>
          ) : (
            <>
              {/* Desktop / tablet: table */}
              <div className="hidden xl:block">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Name</TableHead>
                      <TableHead>Email</TableHead>
                      <TableHead>Phone</TableHead>
                      <TableHead>GSTIN</TableHead>
                      <TableHead>State</TableHead>
                      <TableHead className="text-right">Pending</TableHead>
                      <TableHead className="w-10">
                        <span className="sr-only">Actions</span>
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filtered.map((c) => (
                      <TableRow
                        key={c.id}
                        className={c.saving ? "pointer-events-none animate-pulse opacity-60" : undefined}
                      >
                        <TableCell className="font-medium">{c.name}</TableCell>
                        <TableCell className="text-muted-foreground">
                          {c.email}
                        </TableCell>
                        <TableCell className="tabular-nums">
                          {formatPhone(c.phone)}
                        </TableCell>
                        <TableCell className="font-mono text-xs">
                          {c.gstin || (
                            <span className="font-sans text-muted-foreground">
                              Unregistered
                            </span>
                          )}
                        </TableCell>
                        <TableCell>{c.state}</TableCell>
                        <TableCell className="text-right">
                          <Pending amount={getClientPending(c.id)} />
                        </TableCell>
                        <TableCell>
                          <ClientActions
                            client={c}
                            onEdit={openEdit}
                            onDelete={setDeleting}
                          />
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              {/* Phones and tablets: compact rows. Tap a row to edit the client. */}
              <div className="flex flex-col gap-4 xl:hidden">
                {pendingClients.length > 0 ? (
                  <button
                    type="button"
                    onClick={() => setChip(chip === "pending" ? "all" : "pending")}
                    aria-pressed={chip === "pending"}
                    className="flex min-h-14 w-full items-center justify-between gap-3 rounded-2xl bg-warning/10 px-4 py-3 text-left ring-1 ring-warning/25 motion-safe:transition-transform motion-safe:active:scale-[0.99]"
                  >
                    <span className="text-sm">
                      <span className="text-lg font-semibold tabular-nums">{formatINR(pendingTotal)}</span>{" "}
                      <span className="text-muted-foreground">
                        pending from {pendingClients.length}{" "}
                        {pendingClients.length === 1 ? "client" : "clients"}
                      </span>
                    </span>
                    <span className="shrink-0 text-xs font-medium text-warning">
                      {chip === "pending" ? "Show all" : "View"}
                    </span>
                  </button>
                ) : (
                  <p className="rounded-2xl bg-success/10 px-4 py-3 text-sm font-medium text-success ring-1 ring-success/25">
                    ✓ Nothing pending. Every client is clear.
                  </p>
                )}

                <div
                  role="group"
                  aria-label="Filter clients"
                  className="-mx-4 flex [scrollbar-width:none] gap-2 overflow-x-auto px-4 [&::-webkit-scrollbar]:hidden"
                >
                  {chips.map((c) => (
                    <button
                      key={c.value}
                      type="button"
                      aria-pressed={chip === c.value}
                      onClick={() => setChip(c.value)}
                      className={`flex h-11 shrink-0 items-center gap-1.5 rounded-full border px-4 text-sm font-medium motion-safe:transition-colors ${
                        chip === c.value
                          ? "border-transparent bg-foreground text-background"
                          : "bg-card text-muted-foreground"
                      }`}
                    >
                      {c.label}
                      <span className="text-xs tabular-nums opacity-70">{c.n}</span>
                    </button>
                  ))}
                </div>

                {mobileList.length === 0 && (
                  <p className="rounded-2xl border border-dashed py-8 text-center text-sm text-muted-foreground">
                    No clients in this view.
                  </p>
                )}

                <ul className="flex flex-col gap-2.5">
                  {mobileList.map((c) => {
                    const owed = getClientPending(c.id)
                    const name = titleCase(c.name)
                    return (
                      <li
                        key={c.id}
                        className={`rounded-2xl bg-card shadow-sm ring-1 ring-foreground/5 ${c.saving ? "pointer-events-none animate-pulse opacity-60 motion-reduce:animate-none" : ""}`}
                      >
                        <div className="flex items-center gap-1 pr-1">
                          <button
                            type="button"
                            onClick={() => openEdit(c)}
                            className="flex min-h-14 min-w-0 flex-1 items-center gap-3 rounded-2xl p-3 text-left active:bg-muted motion-safe:transition-colors"
                          >
                            <ClientAvatar name={name} className="size-11" />
                            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                              <span className="truncate font-semibold">{name}</span>
                              <span className="truncate text-xs text-muted-foreground">
                                {formatPhone(c.phone)} · {c.state}
                              </span>
                            </span>
                            {owed > 0 ? (
                              <span className="shrink-0 font-semibold tabular-nums">{formatINR(owed)}</span>
                            ) : (
                              <span className="shrink-0 rounded-full bg-success/15 px-2.5 py-1 text-xs font-medium text-success">
                                All clear
                              </span>
                            )}
                          </button>
                          <ClientCardMenu client={c} onEdit={openEdit} onDelete={setDeleting} />
                        </div>
                        {owed > 0 && (
                          <div className="px-3 pb-3">
                            <a
                              href={remindHref(c, owed)}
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
              </div>
            </>
          )}
        </CardContent>
      </Card>

      <ClientFormSheet
        open={sheetOpen}
        onOpenChange={setSheetOpen}
        client={editing}
        onSubmit={handleSubmit}
        saving={saving}
      />

      <AlertDialog
        open={!!deleting}
        onOpenChange={(o) => !o && setDeleting(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {deleting?.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              This removes the client from your list and can&apos;t be undone.
              {deletingPending > 0 &&
                ` They currently have ${formatINR(deletingPending)} in unpaid invoices.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction variant="destructive" onClick={confirmDelete} disabled={saving}>
              Delete client
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
