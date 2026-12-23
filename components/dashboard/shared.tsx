"use client"

import { ArrowDownRightIcon, ArrowUpRightIcon } from "lucide-react"

import { formatINR } from "@/lib/format"
import type { Client, Invoice } from "@/lib/mock-data"
import { todayISO } from "@/lib/today"
import { cn } from "@/lib/utils"

export const card = "rounded-3xl bg-card p-5 shadow-sm ring-1 ring-foreground/5"

export function Delta({
  value,
  label,
  down,
}: {
  value: string
  label: string
  down?: boolean
}) {
  const Icon = down ? ArrowDownRightIcon : ArrowUpRightIcon
  return (
    <span className="inline-flex items-center gap-2 rounded-full bg-muted/70 py-1 pr-3 pl-1 text-sm">
      <span
        className={cn(
          "flex size-5 items-center justify-center rounded-full text-white",
          down ? "bg-destructive" : "bg-primary"
        )}
      >
        <Icon className="size-3.5" />
      </span>
      <span
        className={cn(
          "font-medium",
          down ? "text-destructive" : "text-primary"
        )}
      >
        {value}
      </span>
      <span className="text-muted-foreground">{label}</span>
    </span>
  )
}

const dayMs = 86400000
export const daysFromToday = (iso: string) =>
  Math.round(
    (new Date(iso + "T00:00:00").getTime() -
      new Date(todayISO() + "T00:00:00").getTime()) /
      dayMs
  )

/** Overdue (longest first) then sent invoices due within 7 days (soonest first). */
export function getAttention(list: Invoice[]) {
  const overdue = list
    .filter((i) => i.status === "overdue")
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
  const soon = list
    .filter((i) => i.status === "sent" && daysFromToday(i.dueDate) <= 7)
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
  return [...overdue, ...soon]
}

export function dueText(inv: Invoice) {
  const d = daysFromToday(inv.dueDate)
  if (d < 0) return `${-d} ${d === -1 ? "day" : "days"} overdue`
  if (d === 0) return "due today"
  return `due in ${d} ${d === 1 ? "day" : "days"}`
}

/** Opens WhatsApp with a prefilled reminder (client, amount, invoice number, public link). */
export function remindOnWhatsApp(inv: Invoice, client: Client | undefined) {
  const digits = (client?.phone ?? "").replace(/\D/g, "")
  const phone = digits.length === 10 ? `91${digits}` : digits
  const link = `${window.location.origin}/invoice/${inv.publicId}`
  const text =
    `Hi ${client?.name ?? ""}, a gentle reminder that invoice ${inv.id} for ${formatINR(inv.amount)} ` +
    `is ${dueText(inv)}. You can view and pay it here: ${link}`
  window.open(
    `https://wa.me/${phone}?text=${encodeURIComponent(text)}`,
    "_blank",
    "noopener,noreferrer"
  )
}
