"use client"

import * as React from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { PlusIcon, Trash2Icon } from "lucide-react"
import { toast } from "sonner"

import { DatePicker } from "@/components/invoices/date-picker"
import { toISODate } from "@/components/invoices/date-range-filter"
import { InvoiceDocument } from "@/components/invoices/invoice-document"
import { StickyActions } from "@/components/sticky-actions"
import { Button, buttonVariants } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { formatPaise } from "@/lib/format"
import { calculateInvoice, GST_RATES, paiseToRupees } from "@/lib/invoice-calc"
import {
  hasErrors,
  NOTES_MAX,
  toLineItemInput,
  validateInvoice,
  type InvoiceFormValues,
  type LineItemErrors,
  type LineItemFormValues,
} from "@/lib/invoice-validation"
import {
  addInvoice,
  business,
  clients,
  getInvoiceLineItems,
  getNextInvoiceNumber,
  invoiceSettings,
  isIntraState,
  updateInvoice,
  type Invoice,
  type InvoiceStatus,
} from "@/lib/mock-data"

const gstItems = GST_RATES.map((r) => ({ value: String(r), label: `${r}%` }))

// Keys come from the form (never a module-level counter), so server and client render the same ids.
const newItem = (key: string): LineItemFormValues => ({
  key,
  description: "",
  quantity: "1",
  rate: "",
  discount: "0",
  gst: String(invoiceSettings.defaultGst),
})

/** 150000 -> "1500", 150050 -> "1500.50" (what the rate field shows). */
const paiseToField = (paise: number) =>
  paise % 100 === 0 ? String(paise / 100) : (paise / 100).toFixed(2)

function valuesFromInvoice(inv: Invoice): InvoiceFormValues {
  return {
    clientId: inv.clientId,
    issueDate: inv.issueDate,
    dueDate: inv.dueDate,
    items: getInvoiceLineItems(inv).map((li, i) => ({
      key: `item-${i + 1}`,
      description: li.description,
      quantity: String(li.quantity),
      rate: paiseToField(li.ratePaise),
      discount: String(li.discountPercent),
      gst: String(li.gstPercent),
    })),
    notes: inv.notes ?? "",
  }
}

function addDays(iso: string, days: number) {
  const [y, m, d] = iso.split("-").map(Number)
  return toISODate(new Date(y, m - 1, d + days))
}

/** `invoice` set = edit that invoice; omitted = create a new one. */
export function InvoiceForm({ invoice }: { invoice?: Invoice }) {
  const router = useRouter()
  const editing = !!invoice
  // Keys for rows added later; the initial rows use item-1..n.
  const nextKey = React.useRef(1000)
  const clientItems = clients.map((c) => ({ value: c.id, label: c.name }))

  // Fixed for the lifetime of the page so it can't change while editing.
  const [invoiceNumber] = React.useState(() => invoice?.id ?? getNextInvoiceNumber())
  const [values, setValues] = React.useState<InvoiceFormValues>(() => {
    if (invoice) return valuesFromInvoice(invoice)
    const today = toISODate(new Date())
    return {
      clientId: "",
      issueDate: today,
      dueDate: addDays(today, invoiceSettings.dueDays),
      items: [newItem("item-1")],
      notes: invoiceSettings.notes,
    }
  })
  // Once the user picks a due date themselves, stop auto-moving it with the issue date.
  const [dueEdited, setDueEdited] = React.useState(editing)
  const [submitted, setSubmitted] = React.useState(false)

  const client = clients.find((c) => c.id === values.clientId)
  const intraState = client ? isIntraState(client) : null

  const totals = React.useMemo(
    () => calculateInvoice(values.items.map(toLineItemInput), intraState === true),
    [values.items, intraState]
  )

  const previewItems = values.items.map((it) => ({ description: it.description, ...toLineItemInput(it) }))

  const errors = validateInvoice(values)
  const showErrors = submitted

  const patch = (p: Partial<InvoiceFormValues>) => setValues((v) => ({ ...v, ...p }))
  const patchItem = (key: string, p: Partial<LineItemFormValues>) =>
    setValues((v) => ({
      ...v,
      items: v.items.map((it) => (it.key === key ? { ...it, ...p } : it)),
    }))

  function save(status: Extract<InvoiceStatus, "draft" | "sent">) {
    setSubmitted(true)
    if (hasErrors(errors)) {
      toast.error("Fix the highlighted fields to continue.")
      return
    }
    const fields = {
      clientId: values.clientId,
      issueDate: values.issueDate,
      dueDate: values.dueDate,
      amount: paiseToRupees(totals.totalPaise),
      lineItems: values.items.map((it) => ({
        description: it.description.trim(),
        ...toLineItemInput(it),
      })),
      notes: values.notes.trim() || undefined,
    }

    if (invoice) {
      // Editing keeps the current status, except "Save & send" on a draft.
      const next = status === "sent" && invoice.status === "draft" ? "sent" : invoice.status
      updateInvoice(invoice.id, { ...fields, status: next })
      toast.success(next === "sent" && invoice.status === "draft" ? `${invoice.id} sent` : `${invoice.id} updated`)
      router.push(`/dashboard/invoices/${invoice.id}`)
      return
    }

    addInvoice({ id: invoiceNumber, status, ...fields })
    toast.success(
      status === "draft" ? `${invoiceNumber} saved as draft` : `${invoiceNumber} sent`,
      {
        description:
          status === "sent" && client
            ? `${formatPaise(totals.totalPaise)} to ${client.name}`
            : undefined,
      }
    )
    router.push("/dashboard/invoices")
  }

  const isDraft = !invoice || invoice.status === "draft"
  const cancelHref = invoice ? `/dashboard/invoices/${invoice.id}` : "/dashboard/invoices"

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault()
        save("sent")
      }}
      className="grid items-start gap-6 max-md:pb-20 lg:grid-cols-2"
    >
      <div className="flex min-w-0 flex-col gap-6">
        <Card className="max-md:rounded-none max-md:bg-transparent max-md:py-0 max-md:ring-0">
          <CardHeader className="max-md:px-0">
            <CardTitle>Invoice details</CardTitle>
            <CardDescription>Who you&apos;re billing and when it&apos;s due.</CardDescription>
          </CardHeader>
          <CardContent className="max-md:px-0">
            <FieldGroup>
              <Field>
                <FieldLabel htmlFor="invoice-number">Invoice number</FieldLabel>
                <Input id="invoice-number" value={invoiceNumber} readOnly className="font-mono" />
              </Field>

              <Field data-invalid={showErrors && !!errors.clientId}>
                <FieldLabel htmlFor="client">Client</FieldLabel>
                <Select
                  items={clientItems}
                  value={values.clientId || null}
                  onValueChange={(v) => patch({ clientId: v ?? "" })}
                >
                  <SelectTrigger
                    id="client"
                    className="w-full"
                    aria-invalid={showErrors && !!errors.clientId}
                  >
                    <SelectValue placeholder="Select a client" />
                  </SelectTrigger>
                  <SelectContent>
                    {clients.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {showErrors && <FieldError>{errors.clientId}</FieldError>}
                {client && (
                  <p className="text-xs text-muted-foreground">
                    {client.state} ·{" "}
                    {intraState
                      ? "same state as you, so CGST + SGST applies."
                      : `different state from ${business.state}, so IGST applies.`}
                  </p>
                )}
              </Field>

              <div className="grid gap-4 sm:grid-cols-2">
                <Field data-invalid={showErrors && !!errors.issueDate}>
                  <FieldLabel htmlFor="issue-date">Issue date</FieldLabel>
                  <DatePicker
                    id="issue-date"
                    value={values.issueDate}
                    invalid={showErrors && !!errors.issueDate}
                    onChange={(iso) =>
                      patch({
                        issueDate: iso,
                        ...(dueEdited ? {} : { dueDate: addDays(iso, invoiceSettings.dueDays) }),
                      })
                    }
                  />
                  {showErrors && <FieldError>{errors.issueDate}</FieldError>}
                </Field>
                <Field data-invalid={showErrors && !!errors.dueDate}>
                  <FieldLabel htmlFor="due-date">Due date</FieldLabel>
                  <DatePicker
                    id="due-date"
                    value={values.dueDate}
                    min={values.issueDate || undefined}
                    invalid={showErrors && !!errors.dueDate}
                    onChange={(iso) => {
                      setDueEdited(true)
                      patch({ dueDate: iso })
                    }}
                  />
                  {showErrors && <FieldError>{errors.dueDate}</FieldError>}
                </Field>
              </div>
            </FieldGroup>
          </CardContent>
        </Card>

        <Card className="max-md:rounded-none max-md:bg-transparent max-md:py-0 max-md:ring-0 max-md:border-t max-md:pt-6">
          <CardHeader className="max-md:px-0">
            <CardTitle>Line items</CardTitle>
            <CardDescription>Rates are in ₹ and exclude GST.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4 max-md:px-0">
            {values.items.map((item, i) => (
              <LineItemRow
                key={item.key}
                index={i}
                item={item}
                errors={showErrors ? errors.lineItems[i] : undefined}
                amount={totals.lines[i]?.totalPaise ?? 0}
                canRemove={values.items.length > 1}
                onChange={(p) => patchItem(item.key, p)}
                onRemove={() =>
                  patch({ items: values.items.filter((it) => it.key !== item.key) })
                }
              />
            ))}
            {showErrors && errors.items && (
              <p role="alert" className="text-sm text-destructive">
                {errors.items}
              </p>
            )}
            <Button
              type="button"
              variant="outline"
              className="self-start"
              onClick={() => patch({ items: [...values.items, newItem(`item-${++nextKey.current}`)] })}
            >
              <PlusIcon />
              Add line item
            </Button>
          </CardContent>
        </Card>

        <Card className="max-md:rounded-none max-md:bg-transparent max-md:py-0 max-md:ring-0 max-md:border-t max-md:pt-6">
          <CardHeader className="max-md:px-0">
            <CardTitle>Notes</CardTitle>
            <CardDescription>Optional. Shown at the bottom of the invoice.</CardDescription>
          </CardHeader>
          <CardContent className="max-md:px-0">
            <Field data-invalid={showErrors && !!errors.notes}>
              <FieldLabel htmlFor="notes" className="sr-only">
                Notes
              </FieldLabel>
              <Textarea
                id="notes"
                value={values.notes}
                onChange={(e) => patch({ notes: e.target.value })}
                aria-invalid={showErrors && !!errors.notes}
                rows={3}
                placeholder="Bank details, payment terms, thank-you note…"
              />
              <div className="flex justify-between gap-2">
                <FieldError>{showErrors ? errors.notes : undefined}</FieldError>
                <span
                  className={
                    "ml-auto text-xs tabular-nums " +
                    (values.notes.length > NOTES_MAX ? "text-destructive" : "text-muted-foreground")
                  }
                >
                  {values.notes.length}/{NOTES_MAX}
                </span>
              </div>
            </Field>
          </CardContent>
        </Card>

        <StickyActions className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Link href={cancelHref} className={buttonVariants({ variant: "ghost", className: "max-md:flex-1" })}>
            Cancel
          </Link>
          {isDraft ? (
            <>
              <Button type="button" variant="outline" className="max-md:flex-1" onClick={() => save("draft")}>
                Save draft
              </Button>
              <Button type="submit" className="max-md:flex-1">Save &amp; send</Button>
            </>
          ) : (
            <Button type="button" className="max-md:flex-1" onClick={() => save("draft")}>
              Save changes
            </Button>
          )}
        </StickyActions>
      </div>

      {/* Below the form on mobile (DOM order); beside it and sticky on desktop. */}
      <div className="min-w-0 lg:sticky lg:top-4">
        <h2 className="mb-2 text-sm font-medium text-muted-foreground">Preview</h2>
        <InvoiceDocument
          number={invoiceNumber}
          status={invoice?.status ?? "draft"}
          client={client}
          issueDate={values.issueDate}
          dueDate={values.dueDate}
          items={previewItems}
          totals={totals}
          intraState={intraState}
          notes={values.notes}
        />
      </div>
    </form>
  )
}

function LineItemRow({
  index,
  item,
  errors = {},
  amount,
  canRemove,
  onChange,
  onRemove,
}: {
  index: number
  item: LineItemFormValues
  errors?: LineItemErrors
  amount: number
  canRemove: boolean
  onChange: (p: Partial<LineItemFormValues>) => void
  onRemove: () => void
}) {
  const id = (f: string) => `${item.key}-${f}`
  const n = index + 1

  return (
    <fieldset className="@container flex flex-col gap-3 rounded-lg border p-3">
      <legend className="px-1 text-xs font-medium text-muted-foreground">Item {n}</legend>

      <Field data-invalid={!!errors.description}>
        <FieldLabel htmlFor={id("desc")}>Description</FieldLabel>
        <Input
          id={id("desc")}
          value={item.description}
          onChange={(e) => onChange({ description: e.target.value })}
          aria-invalid={!!errors.description}
          placeholder="Website design — homepage"
          autoComplete="off"
        />
        <FieldError>{errors.description}</FieldError>
      </Field>

      <div className="grid grid-cols-2 gap-3 @lg:grid-cols-4">
        <Field data-invalid={!!errors.quantity}>
          <FieldLabel htmlFor={id("qty")}>Quantity</FieldLabel>
          <Input
            id={id("qty")}
            inputMode="decimal"
            value={item.quantity}
            onChange={(e) => onChange({ quantity: e.target.value })}
            aria-invalid={!!errors.quantity}
          />
          <FieldError>{errors.quantity}</FieldError>
        </Field>

        <Field data-invalid={!!errors.rate}>
          <FieldLabel htmlFor={id("rate")}>Rate (₹)</FieldLabel>
          <Input
            id={id("rate")}
            inputMode="decimal"
            value={item.rate}
            onChange={(e) => onChange({ rate: e.target.value })}
            aria-invalid={!!errors.rate}
            placeholder="0.00"
          />
          <FieldError>{errors.rate}</FieldError>
        </Field>

        <Field data-invalid={!!errors.discount}>
          <FieldLabel htmlFor={id("disc")}>Discount %</FieldLabel>
          <Input
            id={id("disc")}
            inputMode="decimal"
            value={item.discount}
            onChange={(e) => onChange({ discount: e.target.value })}
            aria-invalid={!!errors.discount}
          />
          <FieldError>{errors.discount}</FieldError>
        </Field>

        <Field data-invalid={!!errors.gst}>
          <FieldLabel htmlFor={id("gst")}>GST %</FieldLabel>
          <Select items={gstItems} value={item.gst} onValueChange={(v) => onChange({ gst: v ?? "" })}>
            <SelectTrigger id={id("gst")} className="w-full" aria-invalid={!!errors.gst}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {gstItems.map((g) => (
                <SelectItem key={g.value} value={g.value}>
                  {g.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <FieldError>{errors.gst}</FieldError>
        </Field>
      </div>

      <div className="flex items-center justify-between gap-2">
        <p className="text-sm text-muted-foreground">
          Line total (incl. GST){" "}
          <span className="font-medium text-foreground tabular-nums">{formatPaise(amount)}</span>
        </p>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={onRemove}
          disabled={!canRemove}
          aria-label={`Remove item ${n}`}
        >
          <Trash2Icon />
          Remove
        </Button>
      </div>
    </fieldset>
  )
}
