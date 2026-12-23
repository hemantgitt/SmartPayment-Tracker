"use server"

import { revalidatePath } from "next/cache"

import { auth } from "@/auth"
import { db } from "@/lib/db"
import { isIntraState } from "@/lib/data-helpers"
import { calculateInvoice, paiseToRupees } from "@/lib/invoice-calc"
import { toUiBusiness } from "@/lib/invoice-queries"
import {
  hasErrors,
  toLineItemInput,
  validateInvoice,
  type InvoiceFormValues,
} from "@/lib/invoice-validation"
import { todayISO } from "@/lib/today"

export type InvoiceResult<T = object> = ({ ok: true } & T) | { ok: false; error: string }

const SIGNED_OUT = { ok: false, error: "You're signed out. Please log in again." } as const
const asDate = (iso: string) => new Date(`${iso}T00:00:00Z`)

async function userId() {
  const session = await auth()
  return session?.user?.id ?? null
}

function refresh() {
  revalidatePath("/", "layout") // dashboard, invoices, clients and the bell all read the same invoices
}

/** Validates the form on the server too, and works out the payable total from the line items. */
async function prepare(uid: string, values: InvoiceFormValues, strict: boolean) {
  const errors = validateInvoice(values, strict)
  if (hasErrors(errors)) return { error: "Fix the highlighted fields to continue.", data: null, lineItems: null } as const
  const client = await db.client.findFirst({ where: { id: values.clientId, userId: uid } })
  if (!client) return { error: "Select a client.", data: null, lineItems: null } as const

  const items = values.items.map((it) => ({
    description: it.description.trim(),
    hsn: it.hsn.trim() || null,
    ...toLineItemInput(it),
  }))
  const { business } = toUiBusiness(await db.business.findUnique({ where: { userId: uid } }), {
    name: "",
    email: "",
    phone: "",
  })
  const totals = calculateInvoice(items, isIntraState(client, business))
  return {
    error: null,
    data: {
      clientId: client.id,
      issueDate: asDate(values.issueDate),
      dueDate: asDate(values.dueDate),
      amount: paiseToRupees(totals.totalPaise),
      notes: values.notes.trim() || null,
    },
    lineItems: items.map((it, position) => ({
      position,
      description: it.description,
      hsn: it.hsn,
      quantity: it.quantity,
      ratePaise: it.ratePaise,
      discountPercent: it.discountPercent,
      gstPercent: it.gstPercent,
    })),
  }
}

/** Next <prefix>-<year>-<4 digits> number for this user. */
async function nextNumber(uid: string) {
  const biz = await db.business.findUnique({ where: { userId: uid }, select: { invoicePrefix: true } })
  const prefix = `${biz?.invoicePrefix || "INV"}-${todayISO().slice(0, 4)}-`
  const existing = await db.invoice.findMany({
    where: { userId: uid, number: { startsWith: prefix } },
    select: { number: true },
  })
  const last = existing.reduce((m, i) => Math.max(m, Number(i.number.slice(prefix.length)) || 0), 0)
  return `${prefix}${String(last + 1).padStart(4, "0")}`
}

export async function createInvoiceAction(
  values: InvoiceFormValues,
  status: "draft" | "sent"
): Promise<InvoiceResult<{ number: string }>> {
  const uid = await userId()
  if (!uid) return SIGNED_OUT
  const prepared = await prepare(uid, values, status === "sent")
  if (!prepared.data) return { ok: false, error: prepared.error ?? "Invalid invoice." }

  // Two saves at the same moment can pick the same number; the unique index rejects one, so try again.
  for (let attempt = 0; attempt < 4; attempt++) {
    const number = await nextNumber(uid)
    try {
      await db.invoice.create({
        data: {
          userId: uid,
          number,
          publicId: crypto.randomUUID().replace(/-/g, "").slice(0, 14),
          status,
          ...prepared.data,
          lineItems: { create: prepared.lineItems },
        },
      })
      refresh()
      return { ok: true, number }
    } catch (e) {
      if ((e as { code?: string }).code === "P2002") continue
      console.error("[invoices] create failed:", e)
      break
    }
  }
  return { ok: false, error: "Couldn't save the invoice. Please try again." }
}

export async function updateInvoiceAction(
  number: string,
  values: InvoiceFormValues,
  sendNow: boolean
): Promise<InvoiceResult<{ sent: boolean }>> {
  const uid = await userId()
  if (!uid) return SIGNED_OUT
  const existing = await db.invoice.findUnique({ where: { userId_number: { userId: uid, number } } })
  if (!existing) return { ok: false, error: "Invoice not found." }
  if (existing.status === "paid") return { ok: false, error: "Paid invoices can't be edited." }
  // Only a draft that stays a draft may be incomplete.
  const prepared = await prepare(uid, values, sendNow || existing.status !== "draft")
  if (!prepared.data) return { ok: false, error: prepared.error ?? "Invalid invoice." }

  const sent = sendNow && existing.status === "draft"
  try {
    await db.$transaction([
      db.invoiceLineItem.deleteMany({ where: { invoiceId: existing.id } }),
      db.invoice.update({
        where: { id: existing.id },
        data: {
          ...prepared.data,
          status: sent ? "sent" : existing.status,
          lineItems: { create: prepared.lineItems },
        },
      }),
    ])
    refresh()
    return { ok: true, sent }
  } catch (e) {
    console.error("[invoices] update failed:", e)
    return { ok: false, error: "Couldn't save the invoice. Please try again." }
  }
}

/** Mark paid, send a draft, or undo a mark-paid (pass the previous status and paid date). */
export async function setInvoiceStatusAction(
  number: string,
  status: "draft" | "sent" | "paid",
  paidDate?: string | null
): Promise<InvoiceResult> {
  const uid = await userId()
  if (!uid) return SIGNED_OUT
  try {
    const { count } = await db.invoice.updateMany({
      where: { userId: uid, number },
      data: {
        status,
        paidDate: status === "paid" ? asDate(paidDate ?? todayISO()) : null,
      },
    })
    if (count === 0) return { ok: false, error: "Invoice not found." }
    refresh()
    return { ok: true }
  } catch (e) {
    console.error("[invoices] status failed:", e)
    return { ok: false, error: "Couldn't update the invoice. Please try again." }
  }
}

export async function deleteInvoiceAction(number: string): Promise<InvoiceResult> {
  const uid = await userId()
  if (!uid) return SIGNED_OUT
  try {
    // Only drafts can go. An invoice that has been issued keeps its number for good, so numbering has no gaps or repeats.
    const { count } = await db.invoice.deleteMany({ where: { userId: uid, number, status: "draft" } })
    if (count === 0) {
      const exists = await db.invoice.findUnique({ where: { userId_number: { userId: uid, number } } })
      return {
        ok: false,
        error: exists
          ? "Only draft invoices can be deleted. Issued invoices keep their number."
          : "Invoice not found.",
      }
    }
    refresh()
    return { ok: true }
  } catch (e) {
    console.error("[invoices] delete failed:", e)
    return { ok: false, error: "Couldn't delete the invoice. Please try again." }
  }
}
