"use client"

import * as React from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import {
  AlertTriangleIcon,
  CheckCircle2Icon,
  ChevronDownIcon,
  Loader2Icon,
  PlusIcon,
  Trash2Icon,
} from "lucide-react"
import { toast } from "sonner"

import { ClientAvatar } from "@/components/client-avatar"
import { DatePicker } from "@/components/invoices/date-picker"
import { toISODate } from "@/components/invoices/date-range-filter"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { cn } from "@/lib/utils"
import { InvoiceDocument } from "@/components/invoices/invoice-document"
import { StickyActions } from "@/components/sticky-actions"
import { Button, buttonVariants } from "@/components/ui/button"
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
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
import { calculateInvoice, GST_RATES } from "@/lib/invoice-calc"
import {
  hasErrors,
  NOTES_MAX,
  toLineItemInput,
  validateInvoice,
  type InvoiceFormValues,
  type LineItemErrors,
  type LineItemFormValues,
} from "@/lib/invoice-validation"
import { createInvoiceAction, updateInvoiceAction } from "@/app/actions/invoices"
import { useData } from "@/components/data-provider"
import { invoiceLabel } from "@/lib/invoice-label"
import { getInvoiceLineItems } from "@/lib/data-helpers"
import type { Invoice, InvoiceStatus } from "@/lib/types"

const gstItems = GST_RATES.map((r) => ({ value: String(r), label: `${r}%` }))

// Keys come from the form (never a module-level counter), so server and client render the same ids.
const newItem = (key: string, defaultGst: number): LineItemFormValues => ({
  key,
  description: "",
  hsn: "",
  quantity: "1",
  rate: "",
  discount: "0",
  gst: String(defaultGst),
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
      hsn: li.hsn ?? "",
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
export function InvoiceForm({ invoice, initialClientId }: { invoice?: Invoice; initialClientId?: string }) {
  const router = useRouter()
  const { clients, business, settings, isIntraState, getNextInvoiceNumber } = useData()
  const [saving, startSaving] = React.useTransition()
  const [savingAs, setSavingAs] = React.useState<"draft" | "sent">("sent")
  // These print on every invoice, so tell the user before they create one without them.
  const missingBusiness = [
    ["GSTIN", business.gstin],
    ["address", business.address],
    ["state", business.state],
    ["bank details", business.bank.accountNumber && business.bank.ifsc],
  ]
    .filter(([, v]) => !v)
    .map(([label]) => label)
  const editing = !!invoice
  // Keys for rows added later; the initial rows use item-1..n.
  const nextKey = React.useRef(1000)
  const clientItems = clients.map((c) => ({ value: c.id, label: c.name }))

  // Fixed for the lifetime of the page so it can't change while editing.
  const [invoiceNumber] = React.useState(
    () => invoice?.id ?? getNextInvoiceNumber()
  )
  const [values, setValues] = React.useState<InvoiceFormValues>(() => {
    if (invoice) return valuesFromInvoice(invoice)
    const today = toISODate(new Date())
    return {
      clientId: clients.some((c) => c.id === initialClientId) ? initialClientId! : "",
      issueDate: today,
      dueDate: addDays(today, settings.dueDays),
      items: [newItem("item-1", settings.defaultGst)],
      notes: settings.notes,
    }
  })
  // Once the user picks a due date themselves, stop auto-moving it with the issue date.
  const [dueEdited, setDueEdited] = React.useState(editing)
  const [submitted, setSubmitted] = React.useState(false)
  // Phones/tablets: one pane at a time. From lg the form and preview sit side by side.
  const [pane, setPane] = React.useState<"form" | "preview">("form")

  const client = clients.find((c) => c.id === values.clientId)
  const intraState = client ? isIntraState(client) : null

  const totals = React.useMemo(
    () =>
      calculateInvoice(values.items.map(toLineItemInput), intraState === true),
    [values.items, intraState]
  )

  const previewItems = values.items.map((it) => ({
    description: it.description,
    hsn: it.hsn.trim(),
    ...toLineItemInput(it),
  }))

  // A draft that stays a draft may be incomplete; sending (or editing an issued invoice) may not.
  const [strict, setStrict] = React.useState(true)
  const errors = validateInvoice(values, strict)
  const showErrors = submitted
  const formRef = React.useRef<HTMLFormElement>(null)

  const patch = (p: Partial<InvoiceFormValues>) =>
    setValues((v) => ({ ...v, ...p }))
  const patchItem = (key: string, p: Partial<LineItemFormValues>) =>
    setValues((v) => ({
      ...v,
      items: v.items.map((it) => (it.key === key ? { ...it, ...p } : it)),
    }))

  function save(status: Extract<InvoiceStatus, "draft" | "sent">) {
    const isStrict = status === "sent" || (!!invoice && invoice.status !== "draft")
    setStrict(isStrict)
    setSubmitted(true)
    if (hasErrors(validateInvoice(values, isStrict))) {
      toast.error("Fix the highlighted fields to continue.")
      // Once the errors have rendered, bring the first one into view.
      window.setTimeout(() => {
        const first = formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"], [role="alert"]')
        if (!first) return
        const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches
        first.scrollIntoView({ block: "center", behavior: calm ? "auto" : "smooth" })
        if (first.matches("input, textarea, button")) first.focus({ preventScroll: true })
      }, 60)
      return
    }
    setSavingAs(status)
    const label = (number: string) => invoiceLabel(client?.name, number)
    startSaving(async () => {
      const tid = toast.loading(
        invoice
          ? `Saving ${label(invoice.id)}…`
          : status === "draft"
            ? `Saving draft for ${client?.name ?? "client"}…`
            : `Creating invoice for ${client?.name ?? "client"}…`
      )
      if (invoice) {
        // Editing keeps the current status, except "Save & send" on a draft.
        const res = await updateInvoiceAction(invoice.id, values, status === "sent")
        if (!res.ok) return void toast.error(res.error, { id: tid })
        toast.success(res.sent ? `${label(invoice.id)} sent` : `${label(invoice.id)} updated`, { id: tid })
        router.push(`/dashboard/invoices/${invoice.id}`)
        return
      }

      const res = await createInvoiceAction(values, status)
      if (!res.ok) return void toast.error(res.error, { id: tid })
      toast.success(
        status === "draft"
          ? `${label(res.number)} saved as draft`
          : `${label(res.number)} created`,
        {
          id: tid,
          description:
            status === "sent" && client
              ? `${formatPaise(totals.totalPaise)} to ${client.name}`
              : undefined,
        }
      )
      router.push("/dashboard/invoices")
    })
  }

  const isDraft = !invoice || invoice.status === "draft"
  const cancelHref = invoice
    ? `/dashboard/invoices/${invoice.id}`
    : "/dashboard/invoices"

  return (
    <form
      ref={formRef}
      noValidate
      onSubmit={(e) => {
        e.preventDefault()
        save("sent")
      }}
      className="grid items-start gap-5 **:data-[slot=input]:h-11 **:data-[slot=input]:rounded-xl **:data-[slot=input]:border-transparent **:data-[slot=input]:bg-muted/60 **:data-[slot=select-trigger]:h-11 **:data-[slot=select-trigger]:rounded-xl **:data-[slot=select-trigger]:border-transparent **:data-[slot=select-trigger]:bg-muted/60 **:data-[slot=textarea]:rounded-xl **:data-[slot=textarea]:border-transparent **:data-[slot=textarea]:bg-muted/60 max-md:pb-32 lg:grid-cols-2 lg:gap-6"
    >
      <ToggleGroup
        spacing={0}
        value={[pane]}
        onValueChange={(v) => v[0] && setPane(v[0] as "form" | "preview")}
        aria-label="Form or preview"
        className="w-full gap-0.5 rounded-full bg-muted p-0.5 lg:hidden"
      >
        {(["form", "preview"] as const).map((p) => (
          <ToggleGroupItem
            key={p}
            value={p}
            className="h-9 flex-1 rounded-full! text-sm text-muted-foreground hover:bg-transparent aria-pressed:bg-background aria-pressed:text-foreground aria-pressed:shadow-sm"
          >
            {p === "form" ? "Form" : "Preview"}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>

      <div className="flex min-w-0 flex-col gap-5">
        <div
          className={cn(
            "flex flex-col gap-5",
            pane === "preview" && "max-lg:hidden"
          )}
        >
          {missingBusiness.length > 0 && (
            <div
              role="alert"
              className="flex items-start gap-3 rounded-2xl border border-warning/30 bg-warning/10 p-4 text-sm"
            >
              <AlertTriangleIcon className="mt-0.5 size-4 shrink-0 text-warning" />
              <p className="min-w-0 flex-1">
                <span className="font-medium">Your business details are incomplete.</span>{" "}
                <span className="text-muted-foreground">
                  Add your {missingBusiness.join(", ")} so they appear on this invoice.
                </span>{" "}
                <Link
                  href="/dashboard/settings"
                  className="font-medium text-primary underline-offset-4 hover:underline"
                >
                  Open Settings
                </Link>
              </p>
            </div>
          )}
          <Section
            step={1}
            title="Invoice details"
            description="Who you're billing and when it's due."
            aside={
              <span className="rounded-full bg-muted px-3 py-1 font-mono text-xs text-muted-foreground">
                {invoiceNumber}
              </span>
            }
          >
            <FieldGroup>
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
                  <div className="flex items-center gap-3 rounded-xl bg-muted/60 p-3 md:hidden">
                    <ClientAvatar name={client.name} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold">{client.name}</p>
                      <p className="truncate text-sm text-muted-foreground">
                        {client.email}
                      </p>
                    </div>
                    <CheckCircle2Icon className="size-6 shrink-0 text-primary" />
                  </div>
                )}
                {client && (
                  <p className="text-xs text-muted-foreground">
                    {client.state} ·{" "}
                    {intraState
                      ? "same state as you, so CGST + SGST applies."
                      : business.state
                        ? `different state from ${business.state}, so IGST applies.`
                        : "set your state in Settings to charge CGST + SGST for same-state clients; IGST applies for now."}
                  </p>
                )}
              </Field>

              <div className="grid grid-cols-2 gap-3 sm:gap-4">
                <Field data-invalid={showErrors && !!errors.issueDate}>
                  <FieldLabel htmlFor="issue-date">Issue date</FieldLabel>
                  <DatePicker
                    id="issue-date"
                    value={values.issueDate}
                    invalid={showErrors && !!errors.issueDate}
                    onChange={(iso) =>
                      patch({
                        issueDate: iso,
                        ...(dueEdited
                          ? {}
                          : { dueDate: addDays(iso, settings.dueDays) }),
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
          </Section>

          <Section
            step={2}
            title="Line items"
            description="Rates are in ₹ and exclude GST."
          >
            <div className="flex flex-col gap-4">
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
                    patch({
                      items: values.items.filter((it) => it.key !== item.key),
                    })
                  }
                />
              ))}
              {showErrors && (errors.items || errors.total) && (
                <p role="alert" className="text-sm text-destructive">
                  {errors.items ?? errors.total}
                </p>
              )}
              <Button
                type="button"
                variant="outline"
                className="self-start rounded-full border-dashed bg-transparent max-md:w-full"
                onClick={() =>
                  patch({
                    items: [
                      ...values.items,
                      newItem(`item-${++nextKey.current}`, settings.defaultGst),
                    ],
                  })
                }
              >
                <PlusIcon />
                Add new line
              </Button>
            </div>
          </Section>

          <TotalsSummary totals={totals} intraState={intraState} />

          <Section
            step={3}
            title="Notes"
            description="Optional. Shown at the bottom of the invoice."
          >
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
                    (values.notes.length > NOTES_MAX
                      ? "text-destructive"
                      : "text-muted-foreground")
                  }
                >
                  {values.notes.length}/{NOTES_MAX}
                </span>
              </div>
            </Field>
          </Section>
        </div>
        <StickyActions className="flex flex-col-reverse gap-2 max-md:items-center sm:flex-row sm:justify-end">
          <div className="mr-auto min-w-0 md:hidden">
            <p className="text-xs text-muted-foreground">Total</p>
            <p className="truncate text-lg leading-tight font-semibold tabular-nums">
              {formatPaise(totals.totalPaise)}
            </p>
          </div>
          <Link
            href={cancelHref}
            className={buttonVariants({
              variant: "ghost",
              className: "max-md:hidden",
            })}
          >
            Cancel
          </Link>
          {isDraft ? (
            <>
              <Button
                type="button"
                variant="outline"
                className="max-md:bg-card"
                onClick={() => save("draft")}
                disabled={saving}
              >
                {saving && savingAs === "draft" && <Loader2Icon className="animate-spin" />}
                {saving && savingAs === "draft" ? "Saving…" : "Save draft"}
              </Button>
              <Button type="submit" disabled={saving}>
                {saving && savingAs === "sent" && <Loader2Icon className="animate-spin" />}
                {saving && savingAs === "sent" ? "Saving…" : "Save & send"}
              </Button>
            </>
          ) : (
            <Button type="button" onClick={() => save("draft")} disabled={saving}>
              {saving && <Loader2Icon className="animate-spin" />}
              {saving ? "Saving…" : "Save changes"}
            </Button>
          )}
        </StickyActions>
      </div>

      {/* Below the form on mobile (DOM order); beside it and sticky on desktop. */}
      <div
        className={cn(
          "min-w-0 lg:sticky lg:top-4",
          pane === "form" && "max-lg:hidden"
        )}
      >
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-semibold">Live preview</h2>
          <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <span className="size-1.5 rounded-full bg-success" />
            Updates as you type
          </span>
        </div>
        <InvoiceDocument
          business={business}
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

function Section({
  step,
  title,
  description,
  aside,
  children,
}: {
  step: number
  title: string
  description: string
  aside?: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <section className="rounded-3xl bg-card p-5 shadow-sm ring-1 ring-foreground/5 md:p-6">
      <header className="mb-5 flex items-start gap-3">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-zinc-900 text-sm font-semibold text-white dark:bg-white dark:text-zinc-900">
          {step}
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="text-base font-semibold">{title}</h2>
          <p className="text-sm text-muted-foreground">{description}</p>
        </div>
        {aside}
      </header>
      {children}
    </section>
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
  // HSN and discount live under "More" on narrow screens; open it when they hold something or an error.
  const [more, setMore] = React.useState(false)
  const moreOpen =
    more || !!item.hsn || (item.discount.trim() !== "" && Number(item.discount) !== 0) || !!errors.discount

  return (
    <div
      role="group"
      aria-label={`Item ${n}`}
      className="@container flex flex-col gap-3 rounded-2xl bg-muted/40 p-4"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="rounded-full bg-zinc-900 px-3 py-1 text-xs font-medium text-white dark:bg-white dark:text-zinc-900">
          Item {n}
        </span>
        <span className="text-sm text-muted-foreground">
          Line total{" "}
          <span className="font-semibold text-foreground tabular-nums">
            {formatPaise(amount)}
          </span>
        </span>
      </div>

      <Field data-invalid={!!errors.description}>
        <FieldLabel htmlFor={id("desc")}>Description</FieldLabel>
        <Input
          id={id("desc")}
          value={item.description}
          onChange={(e) => onChange({ description: e.target.value })}
          aria-invalid={!!errors.description}
          placeholder="Website design — homepage"
          autoComplete="off"
          enterKeyHint="next"
        />
        <FieldError>{errors.description}</FieldError>
      </Field>

      <div className="grid grid-cols-[0.8fr_1.4fr_1fr] gap-2.5">
        <Field data-invalid={!!errors.quantity}>
          <FieldLabel htmlFor={id("qty")}>Qty</FieldLabel>
          <Input
            id={id("qty")}
            inputMode="decimal"
            value={item.quantity}
            onChange={(e) => onChange({ quantity: e.target.value })}
            aria-invalid={!!errors.quantity}
            className="max-md:text-base"
          />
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
            className="max-md:text-base"
          />
        </Field>

        <Field data-invalid={!!errors.gst}>
          <FieldLabel htmlFor={id("gst")}>GST</FieldLabel>
          <Select
            items={gstItems}
            value={item.gst}
            onValueChange={(v) => onChange({ gst: v ?? "" })}
          >
            <SelectTrigger
              id={id("gst")}
              className="w-full max-md:text-base"
              aria-invalid={!!errors.gst}
            >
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
        </Field>
      </div>
      {(errors.quantity || errors.rate || errors.gst) && (
        <p role="alert" className="-mt-1 text-sm text-destructive">
          {errors.quantity ?? errors.rate ?? errors.gst}
        </p>
      )}

      <button
        type="button"
        onClick={() => setMore((m) => !m)}
        aria-expanded={moreOpen}
        className="-my-1 flex h-11 w-fit items-center gap-1 text-sm font-medium text-primary @lg:hidden"
      >
        More
        <ChevronDownIcon
          className={cn("size-4 motion-safe:transition-transform", moreOpen && "rotate-180")}
        />
      </button>
      <div className={cn("grid-cols-2 gap-2.5 @lg:grid", moreOpen ? "grid" : "hidden")}>
        <Field>
          <FieldLabel htmlFor={id("hsn")}>HSN / SAC</FieldLabel>
          <Input
            id={id("hsn")}
            inputMode="numeric"
            value={item.hsn}
            onChange={(e) =>
              onChange({ hsn: e.target.value.replace(/\D/g, "").slice(0, 8) })
            }
            placeholder="998314"
            autoComplete="off"
            className="max-md:text-base"
          />
        </Field>
        <Field data-invalid={!!errors.discount}>
          <FieldLabel htmlFor={id("disc")}>Discount %</FieldLabel>
          <Input
            id={id("disc")}
            inputMode="decimal"
            value={item.discount}
            onChange={(e) => onChange({ discount: e.target.value })}
            aria-invalid={!!errors.discount}
            className="max-md:text-base"
          />
          <FieldError>{errors.discount}</FieldError>
        </Field>
      </div>

      <div className="flex items-center justify-between gap-2">
        <p className="text-xs text-muted-foreground">Incl. GST</p>
        <Button
          type="button"
          variant="ghost"
          onClick={onRemove}
          disabled={!canRemove}
          aria-label={`Remove item ${n}`}
          className="h-11 px-3"
        >
          <Trash2Icon />
          Remove
        </Button>
      </div>
    </div>
  )
}

function TotalsRow({
  label,
  value,
  strong,
}: {
  label: string
  value: string
  strong?: boolean
}) {
  return (
    <div
      className={
        "flex items-baseline justify-between gap-3 " +
        (strong ? "text-base font-semibold" : "text-sm")
      }
    >
      <dt className={strong ? "" : "text-muted-foreground"}>{label}</dt>
      <dd className="tabular-nums">{value}</dd>
    </div>
  )
}

/** Phones only: where the total comes from. (Desktop has the live invoice preview.) */
function TotalsSummary({
  totals,
  intraState,
}: {
  totals: ReturnType<typeof calculateInvoice>
  intraState: boolean | null
}) {
  return (
    <section className="flex flex-col gap-2 md:hidden" aria-label="Total and taxes">
      <dl className="flex flex-col gap-2 rounded-2xl bg-card p-4 ring-1 ring-foreground/5">
        <TotalsRow label="Subtotal" value={formatPaise(totals.subtotalPaise)} />
        {totals.discountPaise > 0 && (
          <TotalsRow label="Discount" value={`-${formatPaise(totals.discountPaise)}`} />
        )}
        {intraState === null ? (
          <TotalsRow label="GST" value={formatPaise(totals.taxPaise)} />
        ) : intraState === false ? (
          <TotalsRow label="IGST" value={formatPaise(totals.igstPaise)} />
        ) : (
          <>
            <TotalsRow label="CGST" value={formatPaise(totals.cgstPaise)} />
            <TotalsRow label="SGST" value={formatPaise(totals.sgstPaise)} />
          </>
        )}
        {totals.roundOffPaise !== 0 && (
          <TotalsRow label="Round off" value={formatPaise(totals.roundOffPaise)} />
        )}
        <div className="mt-1 border-t pt-3">
          <TotalsRow label="Total" value={formatPaise(totals.totalPaise)} strong />
        </div>
      </dl>
      {intraState === null && (
        <p className="px-1 text-xs text-muted-foreground">
          Pick a client to see the CGST + SGST or IGST split.
        </p>
      )}
    </section>
  )
}
