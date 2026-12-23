"use client"

import * as React from "react"
import Link from "next/link"
import {
  CheckIcon,
  ChevronRightIcon,
  EyeIcon,
  MoreHorizontalIcon,
  SendIcon,
} from "lucide-react"

import { ClientAvatar } from "@/components/client-avatar"
import {
  card,
  daysFromToday,
  remindOnWhatsApp,
} from "@/components/dashboard/shared"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { formatINR } from "@/lib/format"
import { useData } from "@/components/data-provider"
import type { Invoice, InvoiceStatus } from "@/lib/types"
import { cn } from "@/lib/utils"

type Filter = "all" | "paid" | "sent" | "overdue"

// Same labels as the status filters ("sent" is shown as Pending).
const statusUi: Record<
  Exclude<InvoiceStatus, "draft">,
  { label: string; dot: string; text: string; bg: string }
> = {
  paid: { label: "Paid", dot: "bg-success", text: "text-success", bg: "bg-success/10" },
  sent: { label: "Pending", dot: "bg-warning", text: "text-warning", bg: "bg-warning/10" },
  overdue: { label: "Overdue", dot: "bg-destructive", text: "text-destructive", bg: "bg-destructive/10" },
}

const shortDate = (iso: string) =>
  new Date(iso + "T00:00:00").toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
  })

const plural = (n: number) => `${n} ${n === 1 ? "day" : "days"}`

/** Timing line, worked out from the real dates. */
function timing(inv: Invoice) {
  if (inv.status === "paid")
    return inv.paidDate ? `Paid on ${shortDate(inv.paidDate)}` : "Paid"
  const d = daysFromToday(inv.dueDate)
  if (inv.status === "overdue" || d < 0)
    return `Overdue by ${plural(Math.max(1, -d))}`
  return d === 0 ? "Due today" : `Due in ${plural(d)}`
}

function StatusBadge({ status }: { status: Exclude<InvoiceStatus, "draft"> }) {
  const u = statusUi[status]
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium",
        u.bg,
        u.text
      )}
    >
      <span className={cn("size-1.5 rounded-full", u.dot)} />
      {u.label}
    </span>
  )
}

function RowAction({
  label,
  onClick,
  href,
  children,
}: {
  label: string
  onClick?: () => void
  href?: string
  children: React.ReactNode
}) {
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          href ? (
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={label}
              nativeButton={false}
              render={<Link href={href} />}
            />
          ) : (
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={label}
              onClick={onClick}
            />
          )
        }
      >
        {children}
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  )
}

export function RecentInvoicesCard({
  invoices,
  onMarkPaid,
  className,
}: {
  invoices: Invoice[]
  onMarkPaid: (inv: Invoice) => void
  className?: string
}) {
  const { getClient, getClientName } = useData()
  const [tab, setTab] = React.useState<Filter>("all")

  const billed = invoices
    .filter((i) => i.status !== "draft")
    .sort(
      (a, b) =>
        b.issueDate.localeCompare(a.issueDate) || b.id.localeCompare(a.id)
    )
  const count = (f: Filter) =>
    f === "all" ? billed.length : billed.filter((i) => i.status === f).length
  const rows = billed.filter((i) => tab === "all" || i.status === tab).slice(0, 5)

  const tabs: { value: Filter; label: string }[] = [
    { value: "all", label: "All" },
    { value: "paid", label: "Paid" },
    { value: "sent", label: "Pending" },
    { value: "overdue", label: "Overdue" },
  ]

  return (
    <section className={cn(card, "flex flex-col", className)}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-base font-medium">Recent invoices</h3>
        <ToggleGroup
          spacing={0}
          value={[tab]}
          onValueChange={(v) => v[0] && setTab(v[0] as Filter)}
          aria-label="Filter recent invoices"
          className="max-w-full gap-0.5 overflow-x-auto rounded-full bg-muted p-0.5"
        >
          {tabs.map((t) => (
            <ToggleGroupItem
              key={t.value}
              value={t.value}
              className="h-8 rounded-full! px-3 text-sm text-muted-foreground hover:bg-transparent hover:text-foreground aria-pressed:bg-background aria-pressed:text-foreground aria-pressed:shadow-sm"
            >
              {t.label}
              <span className="text-xs tabular-nums opacity-60">
                {count(t.value)}
              </span>
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </div>

      <ul className="mt-2 flex min-h-0 flex-1 flex-col gap-0.5 overflow-hidden">
        {rows.length === 0 && (
          <li className="py-8 text-center text-sm text-muted-foreground">
            No invoices here.
          </li>
        )}
        {rows.map((inv, idx) => {
          const name = getClientName(inv.clientId)
          const status = inv.status as Exclude<InvoiceStatus, "draft">
          const open = inv.status !== "paid"
          const href = `/dashboard/invoices/${inv.id}`
          return (
            <li
              key={inv.id}
              // Short screens show fewer rows instead of scrolling the page.
              className={cn(
                "group/row flex shrink-0 items-center gap-3 rounded-2xl px-2 py-2 transition-colors focus-within:bg-muted/60 hover:bg-muted/60",
                idx >= 2 && "[@media(max-height:780px)]:hidden",
                idx >= 3 && "[@media(max-height:1000px)]:hidden",
                idx >= 4 && "[@media(max-height:1100px)]:hidden"
              )}
            >
              <ClientAvatar name={name} className="size-10" />
              <Link href={href} className="min-w-0 flex-1">
                <span className="block truncate font-medium">{name}</span>
                <span className="block truncate text-xs text-muted-foreground tabular-nums">
                  {inv.id} ·{" "}
                  <span
                    className={cn(
                      inv.status === "overdue" && "text-destructive"
                    )}
                  >
                    {timing(inv)}
                  </span>
                </span>
              </Link>

              {/* Hover actions (pointer devices, wide screens) */}
              <div className="hidden items-center opacity-0 transition-opacity group-focus-within/row:opacity-100 group-hover/row:opacity-100 lg:flex">
                <RowAction label="View" href={href}>
                  <EyeIcon />
                </RowAction>
                {open && (
                  <RowAction label="Remind on WhatsApp" onClick={() => remindOnWhatsApp(inv, getClient(inv.clientId))}>
                    <SendIcon />
                  </RowAction>
                )}
                {open && (
                  <RowAction label="Mark paid" onClick={() => onMarkPaid(inv)}>
                    <CheckIcon />
                  </RowAction>
                )}
              </div>

              <span className="w-28 text-right font-semibold tabular-nums">
                {formatINR(inv.amount)}
              </span>
              <span className="hidden w-24 justify-end sm:flex">
                <StatusBadge status={status} />
              </span>

              {/* Touch / narrow: one ⋯ menu */}
              <DropdownMenu>
                <DropdownMenuTrigger
                  render={
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      className="lg:hidden"
                      aria-label={`Actions for ${inv.id}`}
                    />
                  }
                >
                  <MoreHorizontalIcon />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem render={<Link href={href} />}>
                    <EyeIcon /> View
                  </DropdownMenuItem>
                  {open && (
                    <DropdownMenuItem onClick={() => remindOnWhatsApp(inv, getClient(inv.clientId))}>
                      <SendIcon /> Remind on WhatsApp
                    </DropdownMenuItem>
                  )}
                  {open && (
                    <DropdownMenuItem onClick={() => onMarkPaid(inv)}>
                      <CheckIcon /> Mark paid
                    </DropdownMenuItem>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
            </li>
          )
        })}
      </ul>
      <Link
        href={
          tab === "all"
            ? "/dashboard/invoices"
            : `/dashboard/invoices?status=${tab}`
        }
        className="mt-2 inline-flex shrink-0 items-center gap-1 px-2 text-sm font-medium text-primary"
      >
        View all <ChevronRightIcon className="size-4" />
      </Link>
    </section>
  )
}
