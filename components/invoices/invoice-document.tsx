import { InvoiceStatusBadge } from "@/components/invoice-status-badge"
import { Card, CardContent } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { formatDate, formatPaise } from "@/lib/format"
import type { InvoiceTotals, LineItemInput } from "@/lib/invoice-calc"
import { business, type Client, type InvoiceStatus } from "@/lib/mock-data"
import { cn } from "@/lib/utils"

export type DocumentItem = LineItemInput & { description: string }

export type InvoiceDocumentProps = {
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
  className?: string
}

/**
 * The one invoice layout, used for the live preview in the form, the invoice
 * detail page and the public client page. It only renders; every amount comes
 * from `totals`. Follows the theme on screen; globals.css forces light colours when printing.
 */
export function InvoiceDocument({
  number,
  status,
  issueDate,
  dueDate,
  client,
  items,
  totals,
  intraState,
  notes,
  className,
}: InvoiceDocumentProps) {
  const dash = <span className="text-muted-foreground/70">—</span>
  const showDiscount = totals.discountPaise > 0

  return (
    <Card
      aria-label={`Invoice ${number}`}
      className={cn(
        "invoice-paper print-area @container/invoice w-full shadow-sm",
        className
      )}
    >
      <CardContent className="flex flex-col gap-6 text-sm">
        <div className="flex flex-wrap items-start justify-between gap-4">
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
              <p className="max-w-xs text-muted-foreground">
                {business.address}
              </p>
              <p className="mt-1 font-mono text-xs text-muted-foreground">
                GSTIN {business.gstin}
              </p>
            </div>
          </div>
          <div className="flex flex-col items-end gap-1 text-right">
            <p className="text-lg font-semibold tracking-wide uppercase">
              Tax invoice
            </p>
            <p className="font-medium tabular-nums">{number}</p>
            <InvoiceStatusBadge status={status} />
          </div>
        </div>

        <Separator />

        <div className="grid gap-4 sm:grid-cols-2">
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
          <dl className="grid grid-cols-[auto_1fr] content-start gap-x-4 gap-y-1 sm:text-right">
            <dt className="text-muted-foreground">Issue date</dt>
            <dd className="tabular-nums">
              {issueDate ? formatDate(issueDate) : dash}
            </dd>
            <dt className="text-muted-foreground">Due date</dt>
            <dd className="tabular-nums">
              {dueDate ? formatDate(dueDate) : dash}
            </dd>
            <dt className="text-muted-foreground">Place of supply</dt>
            <dd>{client?.state ?? dash}</dd>
          </dl>
        </div>

        {/* Narrow containers (phones, the form's half-width preview): one block per item. */}
        <ul className="flex flex-col divide-y border-y @lg/invoice:hidden">
          {items.map((item, i) => (
            <li key={i} className="flex items-start justify-between gap-4 py-3">
              <div className="min-w-0">
                <p className="font-medium break-words">
                  {item.description.trim() || (
                    <span className="text-muted-foreground">Item {i + 1}</span>
                  )}
                </p>
                <p className="text-xs text-muted-foreground tabular-nums">
                  {item.quantity || 0} × {formatPaise(item.ratePaise)}
                  {item.discountPercent
                    ? ` · ${item.discountPercent}% off`
                    : ""}{" "}
                  · GST {item.gstPercent}%
                </p>
              </div>
              <p className="shrink-0 font-medium tabular-nums">
                {formatPaise(totals.lines[i]?.taxablePaise ?? 0)}
              </p>
            </li>
          ))}
          {items.length === 0 && (
            <li className="py-6 text-center text-muted-foreground">
              No line items yet
            </li>
          )}
        </ul>

        <div className="hidden @lg/invoice:block">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="pl-0">Item</TableHead>
                <TableHead className="text-right">Qty</TableHead>
                <TableHead className="text-right">Rate</TableHead>
                {showDiscount && (
                  <TableHead className="text-right">Disc.</TableHead>
                )}
                <TableHead className="text-right">GST</TableHead>
                <TableHead className="pr-0 text-right">Amount</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map((item, i) => (
                <TableRow key={i} className="align-top">
                  <TableCell className="pl-0 break-words whitespace-normal">
                    {item.description.trim() || (
                      <span className="text-muted-foreground">
                        Item {i + 1}
                      </span>
                    )}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {item.quantity || 0}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {formatPaise(item.ratePaise)}
                  </TableCell>
                  {showDiscount && (
                    <TableCell className="text-right tabular-nums">
                      {item.discountPercent ? `${item.discountPercent}%` : "—"}
                    </TableCell>
                  )}
                  <TableCell className="text-right tabular-nums">
                    {item.gstPercent}%
                  </TableCell>
                  <TableCell className="pr-0 text-right font-medium tabular-nums">
                    {formatPaise(totals.lines[i]?.taxablePaise ?? 0)}
                  </TableCell>
                </TableRow>
              ))}
              {items.length === 0 && (
                <TableRow>
                  <TableCell
                    colSpan={showDiscount ? 6 : 5}
                    className="py-6 text-center text-muted-foreground"
                  >
                    No line items yet
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>

        <dl className="ml-auto flex w-full max-w-xs flex-col gap-1.5">
          <Row label="Subtotal" value={formatPaise(totals.subtotalPaise)} />
          {showDiscount && (
            <Row
              label="Discount"
              value={`− ${formatPaise(totals.discountPaise)}`}
            />
          )}
          <Row label="Taxable value" value={formatPaise(totals.taxablePaise)} />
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
          <Separator className="my-1" />
          <div className="flex items-baseline justify-between gap-4 text-base font-semibold">
            <dt>Total</dt>
            <dd className="tabular-nums">{formatPaise(totals.totalPaise)}</dd>
          </div>
        </dl>

        <Separator />

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <SectionLabel>Bank details</SectionLabel>
            <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5">
              <dt className="text-muted-foreground">Account name</dt>
              <dd>{business.bank.accountName}</dd>
              <dt className="text-muted-foreground">Bank</dt>
              <dd>{business.bank.bankName}</dd>
              <dt className="text-muted-foreground">Account no.</dt>
              <dd className="font-mono text-xs leading-5">
                {business.bank.accountNumber}
              </dd>
              <dt className="text-muted-foreground">IFSC</dt>
              <dd className="font-mono text-xs leading-5">
                {business.bank.ifsc}
              </dd>
            </dl>
          </div>
          {business.upiId && (
            <div>
              <SectionLabel>Pay via UPI</SectionLabel>
              <p className="font-mono text-xs leading-5">{business.upiId}</p>
            </div>
          )}
        </div>

        {notes?.trim() && (
          <div>
            <SectionLabel>Notes</SectionLabel>
            <p className="whitespace-pre-wrap text-muted-foreground">
              {notes.trim()}
            </p>
          </div>
        )}

        <p className="text-center text-xs text-muted-foreground">
          This is a computer-generated invoice and does not need a signature.
        </p>
      </CardContent>
    </Card>
  )
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <p className="mb-1 text-xs font-medium tracking-wide text-muted-foreground uppercase">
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
