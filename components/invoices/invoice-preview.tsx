import { Card, CardContent } from "@/components/ui/card"
import { formatDate } from "@/lib/format"
import { rupeesToPaise, type InvoiceTotals } from "@/lib/invoice-calc"
import type { LineItemFormValues } from "@/lib/invoice-validation"
import { business, type Client } from "@/lib/mock-data"

const inrPaise = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})
export const formatPaise = (paise: number) => inrPaise.format(paise / 100)

type Props = {
  invoiceNumber: string
  client: Client | undefined
  issueDate: string
  dueDate: string
  items: LineItemFormValues[]
  totals: InvoiceTotals
  /** true = CGST + SGST, false = IGST, null = no client picked yet */
  intraState: boolean | null
  notes: string
}

export function InvoicePreview({
  invoiceNumber,
  client,
  issueDate,
  dueDate,
  items,
  totals,
  intraState,
  notes,
}: Props) {
  const placeholder = <span className="text-muted-foreground/70">—</span>

  return (
    <Card className="shadow-sm" aria-label="Invoice preview">
      <CardContent className="flex flex-col gap-6 text-sm">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-base font-semibold">{business.name}</p>
            <p className="text-muted-foreground">{business.state}</p>
            <p className="font-mono text-xs text-muted-foreground">GSTIN {business.gstin}</p>
          </div>
          <div className="text-right">
            <p className="text-lg font-semibold tracking-tight uppercase">Tax invoice</p>
            <p className="font-medium tabular-nums">{invoiceNumber}</p>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <p className="mb-1 text-xs font-medium tracking-wide text-muted-foreground uppercase">
              Bill to
            </p>
            {client ? (
              <>
                <p className="font-medium">{client.name}</p>
                <p className="text-muted-foreground">{client.state}</p>
                <p className="font-mono text-xs text-muted-foreground">
                  {client.gstin ? `GSTIN ${client.gstin}` : "Unregistered"}
                </p>
              </>
            ) : (
              <p className="text-muted-foreground">Select a client</p>
            )}
          </div>
          <dl className="grid grid-cols-[auto_1fr] content-start gap-x-4 gap-y-1 sm:text-right">
            <dt className="text-muted-foreground sm:col-start-1">Issued</dt>
            <dd className="tabular-nums">{issueDate ? formatDate(issueDate) : placeholder}</dd>
            <dt className="text-muted-foreground">Due</dt>
            <dd className="tabular-nums">{dueDate ? formatDate(dueDate) : placeholder}</dd>
            <dt className="text-muted-foreground">Supply</dt>
            <dd>
              {intraState === null
                ? placeholder
                : intraState
                  ? "Intra-state"
                  : "Inter-state"}
            </dd>
          </dl>
        </div>

        <div className="-mx-2 overflow-x-auto px-2">
          <table className="w-full min-w-[34rem] text-left">
            <thead>
              <tr className="border-y text-xs text-muted-foreground">
                <th className="py-2 pr-2 font-medium">Item</th>
                <th className="px-2 py-2 text-right font-medium">Qty</th>
                <th className="px-2 py-2 text-right font-medium">Rate</th>
                <th className="px-2 py-2 text-right font-medium">Disc.</th>
                <th className="px-2 py-2 text-right font-medium">GST</th>
                <th className="py-2 pl-2 text-right font-medium">Amount</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item, i) => {
                const line = totals.lines[i]
                return (
                  <tr key={item.key} className="border-b align-top">
                    <td className="py-2 pr-2">
                      {item.description.trim() || (
                        <span className="text-muted-foreground">Item {i + 1}</span>
                      )}
                    </td>
                    <td className="px-2 py-2 text-right tabular-nums">{Number(item.quantity) || 0}</td>
                    <td className="px-2 py-2 text-right tabular-nums">
                      {formatPaise(rupeesToPaise(item.rate) ?? 0)}
                    </td>
                    <td className="px-2 py-2 text-right tabular-nums">{Number(item.discount) || 0}%</td>
                    <td className="px-2 py-2 text-right tabular-nums">{Number(item.gst) || 0}%</td>
                    <td className="py-2 pl-2 text-right font-medium tabular-nums">
                      {formatPaise(line.taxablePaise)}
                    </td>
                  </tr>
                )
              })}
              {items.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-6 text-center text-muted-foreground">
                    No line items yet
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <dl className="ml-auto flex w-full max-w-xs flex-col gap-1.5">
          <Row label="Subtotal" value={formatPaise(totals.subtotalPaise)} />
          {totals.discountPaise > 0 && (
            <Row label="Discount" value={`− ${formatPaise(totals.discountPaise)}`} />
          )}
          <Row label="Taxable value" value={formatPaise(totals.taxablePaise)} />
          {intraState === true && (
            <>
              <Row label="CGST" value={formatPaise(totals.cgstPaise)} />
              <Row label="SGST" value={formatPaise(totals.sgstPaise)} />
            </>
          )}
          {intraState === false && <Row label="IGST" value={formatPaise(totals.igstPaise)} />}
          {intraState === null && (
            <Row label="GST" value={formatPaise(totals.taxPaise)} hint="CGST + SGST or IGST once a client is chosen" />
          )}
          {totals.roundOffPaise !== 0 && (
            <Row
              label="Round off"
              value={`${totals.roundOffPaise < 0 ? "− " : "+ "}${formatPaise(Math.abs(totals.roundOffPaise))}`}
            />
          )}
          <div className="mt-1 flex items-baseline justify-between border-t pt-2 text-base font-semibold">
            <dt>Total</dt>
            <dd className="tabular-nums">{formatPaise(totals.totalPaise)}</dd>
          </div>
        </dl>

        {notes.trim() && (
          <div>
            <p className="mb-1 text-xs font-medium tracking-wide text-muted-foreground uppercase">
              Notes
            </p>
            <p className="whitespace-pre-wrap text-muted-foreground">{notes.trim()}</p>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

function Row({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="flex items-baseline justify-between gap-4">
      <dt className="text-muted-foreground" title={hint}>
        {label}
      </dt>
      <dd className="tabular-nums">{value}</dd>
    </div>
  )
}
