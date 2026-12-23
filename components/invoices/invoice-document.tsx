"use client"

import * as React from "react"
import { CheckIcon, CopyIcon } from "lucide-react"
import { QRCodeSVG } from "qrcode.react"
import { toast } from "sonner"

import { daysFromToday } from "@/components/dashboard/shared"
import { InvoiceStatusPill } from "@/components/invoice-status-badge"
import { formatDate, formatPaise, amountInWords } from "@/lib/format"
import type { InvoiceTotals, LineItemInput } from "@/lib/invoice-calc"
import type { Business, Client, InvoiceStatus } from "@/lib/types"
import { cn } from "@/lib/utils"

export type DocumentItem = LineItemInput & {
  description: string
  /** HSN / SAC code */
  hsn?: string
}

export type InvoiceDocumentProps = {
  /** Whose invoice it is: the name, logo, GSTIN, bank and UPI details shown on it. */
  business: Business
  number: string
  status: InvoiceStatus
  issueDate: string
  dueDate: string
  client: Client | undefined
  items: DocumentItem[]
  /** Result of calculateInvoice for `items`; totals.lines lines up with `items`. */
  totals: InvoiceTotals
  /** true = CGST + SGST, false = IGST, null = no client picked yet */
  intraState: boolean | null
  notes?: string
  /** Paid invoices show the paid date instead of "due in X days". */
  paidDate?: string
  className?: string
}

/** UPI deep link / QR payload with the exact amount. */
export function upiLink(
  business: Pick<Business, "upiId" | "name">,
  number: string,
  totalPaise: number
) {
  const q = new URLSearchParams({
    pa: business.upiId,
    pn: business.name,
    am: (totalPaise / 100).toFixed(2),
    cu: "INR",
    tn: number,
  })
  return `upi://pay?${q.toString().replace(/\+/g, "%20")}`
}

function CopyButton({ value, label }: { value: string; label: string }) {
  const [done, setDone] = React.useState(false)
  return (
    <button
      type="button"
      aria-label={`Copy ${label}`}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value)
          setDone(true)
          toast.success(`${label} copied`)
          setTimeout(() => setDone(false), 1500)
        } catch {
          toast.error("Couldn't copy")
        }
      }}
      className="inline-flex size-6 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-primary/10 hover:text-primary print:hidden"
    >
      {done ? <CheckIcon className="size-3.5" /> : <CopyIcon className="size-3.5" />}
    </button>
  )
}

function dueLine(status: InvoiceStatus, dueDate: string, paidDate?: string) {
  if (status === "draft") return "Draft" // a draft has no countdown yet
  if (status === "paid")
    return paidDate ? `Paid on ${formatDate(paidDate)}` : "Paid"
  if (!dueDate) return null
  const d = daysFromToday(dueDate)
  const days = (n: number) => `${n} ${n === 1 ? "day" : "days"}`
  if (d < 0) return `${days(-d)} overdue`
  return d === 0 ? "Due today" : `Due in ${days(d)}`
}

/**
 * The one invoice layout: invoice view, public page, live preview and print/PDF.
 * It only renders; every amount comes from `totals`. Always light paper (the
 * palette is scoped to .invoice-paper in globals.css), also in dark mode.
 */
export function InvoiceDocument({
  business,
  number,
  status,
  issueDate,
  dueDate,
  client,
  items,
  totals,
  intraState,
  notes,
  paidDate,
  className,
}: InvoiceDocumentProps) {
  const dash = <span className="text-muted-foreground/70">—</span>
  const showDiscount = totals.discountPaise > 0
  const showTaxable = totals.taxablePaise !== totals.subtotalPaise
  const showHsn = items.some((i) => i.hsn)
  const late = status === "overdue" || (status !== "paid" && !!dueDate && daysFromToday(dueDate) < 0)
  const hint = dueLine(status, dueDate, paidDate)
  const bank = business.bank

  return (
    <article
      aria-label={`Invoice ${number}`}
      className={cn(
        "invoice-paper print-area @container/invoice mx-auto w-full max-w-[794px] overflow-hidden rounded-2xl bg-card text-sm text-foreground shadow-sm ring-1 ring-black/5",
        className
      )}
    >
      <div className="h-1.5 bg-primary" />
      <div className="flex flex-col gap-6 p-6 @lg/invoice:p-10">
        {/* Header */}
        <header className="flex flex-col items-start gap-4 @lg/invoice:flex-row @lg/invoice:justify-between">
          <div className="flex min-w-0 items-start gap-3">
            {business.logo && (
              // Data URL from the settings upload, so next/image has nothing to optimise.
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={business.logo}
                alt={`${business.name} logo`}
                className="size-14 shrink-0 rounded-md object-contain"
              />
            )}
            <div className="min-w-0">
              <p className="text-lg font-semibold">{business.name}</p>
              <p className="max-w-xs text-muted-foreground">{business.address}</p>
              <p className="text-muted-foreground">
                {[business.email, business.phone].filter(Boolean).join(" · ")}
              </p>
              {business.gstin && (
                <p className="mt-1 font-mono text-xs text-muted-foreground">
                  GSTIN {business.gstin}
                </p>
              )}
            </div>
          </div>
          <div className="flex flex-col items-start gap-1 text-left @lg/invoice:items-end @lg/invoice:text-right">
            <p className="text-xl font-bold tracking-[0.12em] text-primary uppercase">
              Tax invoice
            </p>
            <p className="font-medium tabular-nums">{number}</p>
            <InvoiceStatusPill status={status} />
          </div>
        </header>

        {/* Amount band */}
        <section className="grid grid-cols-2 items-end gap-4 rounded-xl bg-muted px-5 py-4 @lg/invoice:grid-cols-[1.4fr_1fr_1fr]">
          <div className="col-span-2 @lg/invoice:col-span-1">
            <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
              {status === "paid" ? "Amount paid" : "Amount due"}
            </p>
            <p className="text-3xl font-bold tracking-tight text-primary tabular-nums">
              {formatPaise(totals.totalPaise)}
            </p>
          </div>
          <div>
            <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
              Due date
            </p>
            <p className="font-medium tabular-nums">
              {dueDate ? formatDate(dueDate) : dash}
            </p>
          </div>
          <div>
            <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
              Status
            </p>
            <p className={cn("font-medium", late && "text-destructive")}>
              {hint ?? dash}
            </p>
          </div>
        </section>

        {/* Parties */}
        <section className="grid gap-4 @lg/invoice:grid-cols-2">
          <div>
            <SectionLabel>Bill to</SectionLabel>
            {client ? (
              <div className="flex flex-col gap-0.5">
                <p className="font-medium">{client.name}</p>
                <p className="text-muted-foreground">{client.email}</p>
                <p className="text-muted-foreground">{client.state}</p>
                <p className="font-mono text-xs text-muted-foreground">
                  {client.gstin ? `GSTIN ${client.gstin}` : "Unregistered"}
                </p>
              </div>
            ) : (
              <p className="text-muted-foreground">Select a client</p>
            )}
          </div>
          <div>
            <SectionLabel>Invoice details</SectionLabel>
            <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-1">
              <dt className="text-muted-foreground">Issue date</dt>
              <dd className="tabular-nums">{issueDate ? formatDate(issueDate) : dash}</dd>
              <dt className="text-muted-foreground">Due date</dt>
              <dd className="tabular-nums">{dueDate ? formatDate(dueDate) : dash}</dd>
              <dt className="text-muted-foreground">Place of supply</dt>
              <dd>{client?.state ?? dash}</dd>
            </dl>
          </div>
        </section>

        {/* Items: one block per item in narrow containers, table when there is room */}
        <ul className="flex flex-col divide-y rounded-lg border @lg/invoice:hidden">
          {items.map((item, i) => (
            <li key={i} className="flex items-start justify-between gap-4 p-3">
              <div className="min-w-0">
                <p className="font-medium break-words">
                  {item.description.trim() || (
                    <span className="text-muted-foreground">Item {i + 1}</span>
                  )}
                </p>
                <p className="text-xs text-muted-foreground tabular-nums">
                  {item.hsn ? `HSN/SAC ${item.hsn} · ` : ""}
                  {item.quantity || 0} × {formatPaise(item.ratePaise)}
                  {item.discountPercent ? ` · ${item.discountPercent}% off` : ""} · GST{" "}
                  {item.gstPercent}%
                </p>
              </div>
              <p className="shrink-0 font-medium tabular-nums">
                {formatPaise(totals.lines[i]?.taxablePaise ?? 0)}
              </p>
            </li>
          ))}
          {items.length === 0 && (
            <li className="py-6 text-center text-muted-foreground">No line items yet</li>
          )}
        </ul>

        <div className="hidden overflow-hidden rounded-lg border @lg/invoice:block">
          <table className="w-full text-sm">
            <thead className="bg-muted text-xs tracking-wide text-muted-foreground uppercase">
              <tr className="[&>th]:px-3 [&>th]:py-2.5 [&>th]:font-medium">
                <th className="w-8 text-left">#</th>
                <th className="text-left">Item</th>
                {showHsn && <th className="text-left">HSN/SAC</th>}
                <th className="text-right">Qty</th>
                <th className="text-right">Rate</th>
                {showDiscount && <th className="text-right">Disc.</th>}
                <th className="text-right">GST</th>
                <th className="text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="[&>tr]:break-inside-avoid [&>tr:not(:last-child)]:border-b [&>tr>td]:px-3 [&>tr>td]:py-3">
              {items.map((item, i) => (
                <tr key={i} className="align-top">
                  <td className="text-muted-foreground tabular-nums">{i + 1}</td>
                  <td className="break-words">
                    {item.description.trim() || (
                      <span className="text-muted-foreground">Item {i + 1}</span>
                    )}
                  </td>
                  {showHsn && (
                    <td className="font-mono text-xs text-muted-foreground">
                      {item.hsn || "—"}
                    </td>
                  )}
                  <td className="text-right tabular-nums">{item.quantity || 0}</td>
                  <td className="text-right tabular-nums">{formatPaise(item.ratePaise)}</td>
                  {showDiscount && (
                    <td className="text-right tabular-nums">
                      {item.discountPercent ? `${item.discountPercent}%` : "—"}
                    </td>
                  )}
                  <td className="text-right tabular-nums">{item.gstPercent}%</td>
                  <td className="text-right font-medium tabular-nums">
                    {formatPaise(totals.lines[i]?.taxablePaise ?? 0)}
                  </td>
                </tr>
              ))}
              {items.length === 0 && (
                <tr>
                  <td colSpan={8} className="py-6 text-center text-muted-foreground">
                    No line items yet
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Totals */}
        <div className="flex flex-col gap-2 break-inside-avoid">
          <dl className="ml-auto flex w-full max-w-xs flex-col gap-1.5">
            <Row label="Subtotal" value={formatPaise(totals.subtotalPaise)} />
            {showDiscount && (
              <Row label="Discount" value={`− ${formatPaise(totals.discountPaise)}`} />
            )}
            {showTaxable && (
              <Row label="Taxable value" value={formatPaise(totals.taxablePaise)} />
            )}
            {intraState === true && (
              <>
                <Row label="CGST" value={formatPaise(totals.cgstPaise)} />
                <Row label="SGST" value={formatPaise(totals.sgstPaise)} />
              </>
            )}
            {intraState === false && (
              <Row label="IGST" value={formatPaise(totals.igstPaise)} />
            )}
            {intraState === null && (
              <Row
                label="GST"
                value={formatPaise(totals.taxPaise)}
                hint="Split into CGST + SGST or IGST once a client is chosen"
              />
            )}
            {totals.roundOffPaise !== 0 && (
              <Row
                label="Round off"
                value={`${totals.roundOffPaise < 0 ? "− " : "+ "}${formatPaise(Math.abs(totals.roundOffPaise))}`}
              />
            )}
            <div className="mt-1 flex items-baseline justify-between gap-4 rounded-lg bg-primary px-3 py-2 text-base font-semibold text-primary-foreground">
              <dt>Total</dt>
              <dd className="tabular-nums">{formatPaise(totals.totalPaise)}</dd>
            </div>
          </dl>
          <p className="text-right text-xs text-muted-foreground">
            <span className="font-medium text-foreground">Amount in words: </span>
            {amountInWords(totals.totalPaise)}
          </p>
        </div>

        {/* Payment */}
        <section className="grid gap-5 rounded-xl bg-muted p-5 break-inside-avoid @lg/invoice:grid-cols-[auto_1fr_1fr]">
          {business.upiId && status !== "paid" && totals.totalPaise > 0 && (
            <div className="flex flex-col items-center gap-1.5">
              <div className="rounded-lg bg-white p-2 ring-1 ring-black/5">
                <QRCodeSVG
                  value={upiLink(business, number, totals.totalPaise)}
                  size={104}
                  level="M"
                  fgColor="#18181B"
                  bgColor="#FFFFFF"
                />
              </div>
              <p className="text-xs text-muted-foreground tabular-nums">
                Scan to pay {formatPaise(totals.totalPaise)}
              </p>
            </div>
          )}
          <div>
            <SectionLabel>Pay via UPI</SectionLabel>
            <p className="flex items-center gap-1 font-mono text-xs leading-6">
              {business.upiId}
              <CopyButton value={business.upiId} label="UPI ID" />
            </p>
          </div>
          <div>
            <SectionLabel>Bank details</SectionLabel>
            <dl className="grid grid-cols-[auto_1fr] items-center gap-x-3 gap-y-0.5">
              <dt className="text-muted-foreground">Account name</dt>
              <dd>{bank.accountName}</dd>
              <dt className="text-muted-foreground">Bank</dt>
              <dd>{bank.bankName}</dd>
              <dt className="text-muted-foreground">Account no.</dt>
              <dd className="flex items-center gap-1 font-mono text-xs leading-6">
                {bank.accountNumber}
                <CopyButton value={bank.accountNumber} label="Account number" />
              </dd>
              <dt className="text-muted-foreground">IFSC</dt>
              <dd className="flex items-center gap-1 font-mono text-xs leading-6">
                {bank.ifsc}
                <CopyButton value={bank.ifsc} label="IFSC" />
              </dd>
            </dl>
          </div>
        </section>

        {notes?.trim() && (
          <div className="break-inside-avoid">
            <SectionLabel>Notes</SectionLabel>
            <p className="whitespace-pre-wrap text-muted-foreground">{notes.trim()}</p>
          </div>
        )}

        <footer className="flex items-end justify-between gap-6 pt-6 pb-2 break-inside-avoid">
          <p className="max-w-xs text-xs text-muted-foreground">
            Thank you for your business.
          </p>
          <div className="w-48 text-center">
            <p className="mb-8 text-xs text-muted-foreground">For {business.name}</p>
            <div className="border-t pt-1 text-xs font-medium">Authorised signatory</div>
          </div>
        </footer>
      </div>
    </article>
  )
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <p className="mb-1.5 text-xs font-medium tracking-wide text-muted-foreground uppercase">
      {children}
    </p>
  )
}

function Row({
  label,
  value,
  hint,
}: {
  label: string
  value: string
  hint?: string
}) {
  return (
    <div className="flex items-baseline justify-between gap-4">
      <dt className="text-muted-foreground" title={hint}>
        {label}
      </dt>
      <dd className="tabular-nums">{value}</dd>
    </div>
  )
}
