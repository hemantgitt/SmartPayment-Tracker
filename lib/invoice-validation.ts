import { calculateInvoice, GST_RATES, rupeesToPaise, type LineItemInput } from "@/lib/invoice-calc"

export type LineItemFormValues = {
  /** Stable key for React lists; not validated. */
  key: string
  description: string
  /** HSN/SAC code (optional). */
  hsn: string
  quantity: string
  /** Rupees as typed, e.g. "1,250.50". */
  rate: string
  discount: string
  gst: string
}

export type InvoiceFormValues = {
  clientId: string
  issueDate: string // yyyy-mm-dd or ""
  dueDate: string
  items: LineItemFormValues[]
  notes: string
}

export type LineItemErrors = Partial<Record<"description" | "quantity" | "rate" | "discount" | "gst", string>>

export type InvoiceFormErrors = {
  clientId?: string
  issueDate?: string
  dueDate?: string
  /** Problem with the list as a whole (e.g. it is empty). */
  items?: string
  /** Sending needs a total above ₹0. */
  total?: string
  /** Same length as the items array; {} for a valid row. */
  lineItems: LineItemErrors[]
  notes?: string
}

export const NOTES_MAX = 500
const ISO_RE = /^\d{4}-\d{2}-\d{2}$/

/**
 * `strict` (sending, or editing an invoice that is already out): the item needs a description.
 * Every item needs a rate above ₹0. A draft (strict = false) may leave the description blank; what is typed must still be a valid number.
 */
export function validateLineItem(item: LineItemFormValues, strict = true): LineItemErrors {
  const e: LineItemErrors = {}

  if (strict && item.description.trim().length < 2) e.description = "Describe the item or service."

  const qty = Number(item.quantity)
  if (!item.quantity.trim() || !Number.isFinite(qty)) e.quantity = "Enter a quantity."
  else if (qty <= 0) e.quantity = "Must be more than 0."
  else if (Math.round(qty * 1000) / 1000 !== qty) e.quantity = "Up to 3 decimal places."

  const rate = rupeesToPaise(item.rate)
  // A rate above ₹0 is needed even for drafts.
  if (!item.rate.trim()) e.rate = "Enter a rate."
  else if (rate === null) e.rate = "Enter an amount like 1500 or 1500.50."
  else if (rate === 0) e.rate = "Must be more than ₹0."

  const disc = Number(item.discount.trim() === "" ? "0" : item.discount)
  if (!Number.isFinite(disc)) e.discount = "Enter a percentage."
  else if (disc < 0 || disc > 100) e.discount = "Must be between 0 and 100."
  else if (Math.round(disc * 100) / 100 !== disc) e.discount = "Up to 2 decimal places."

  if (!(GST_RATES as readonly number[]).includes(Number(item.gst))) e.gst = "Choose 0, 5, 18 or 40%."

  return e
}

export function validateInvoice(v: InvoiceFormValues, strict = true): InvoiceFormErrors {
  const errors: InvoiceFormErrors = { lineItems: v.items.map((it) => validateLineItem(it, strict)) }

  if (!v.clientId) errors.clientId = "Select a client."

  if (!ISO_RE.test(v.issueDate)) errors.issueDate = "Pick an issue date."
  if (!ISO_RE.test(v.dueDate)) errors.dueDate = "Pick a due date."
  else if (ISO_RE.test(v.issueDate) && v.dueDate < v.issueDate)
    errors.dueDate = "Due date can't be before the issue date."

  if (v.items.length === 0) errors.items = "Add at least one line item."

  if (strict && errors.lineItems.every((l) => Object.keys(l).length === 0)) {
    const total = calculateInvoice(v.items.map(toLineItemInput), true).totalPaise
    if (v.items.length > 0 && total <= 0) errors.total = "Invoice total must be more than ₹0."
  }

  if (v.notes.length > NOTES_MAX) errors.notes = `Keep notes under ${NOTES_MAX} characters.`

  return errors
}

export function hasErrors(e: InvoiceFormErrors) {
  return (
    !!(e.clientId || e.issueDate || e.dueDate || e.items || e.total || e.notes) ||
    e.lineItems.some((l) => Object.keys(l).length > 0)
  )
}

/** Form strings -> numbers for calculateInvoice. Unparseable fields count as 0. */
export function toLineItemInput(item: LineItemFormValues): LineItemInput {
  return {
    quantity: Number(item.quantity) || 0,
    ratePaise: rupeesToPaise(item.rate) ?? 0,
    discountPercent: Number(item.discount) || 0,
    gstPercent: Number(item.gst) || 0,
  }
}
