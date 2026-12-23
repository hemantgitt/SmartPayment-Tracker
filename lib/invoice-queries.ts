import { db } from "@/lib/db"
import { todayISO } from "@/lib/today"
import type { Client, Invoice, InvoiceLineItem } from "@/lib/mock-data"

const iso = (d: Date) => d.toISOString().slice(0, 10)

type Row = {
  number: string
  publicId: string
  clientId: string
  issueDate: Date
  dueDate: Date
  paidDate: Date | null
  status: Invoice["status"]
  amount: number
  notes: string | null
  lineItems: {
    description: string
    hsn: string | null
    quantity: unknown
    ratePaise: number
    discountPercent: unknown
    gstPercent: number
  }[]
}

export const invoiceInclude = { lineItems: { orderBy: { position: "asc" as const } } }

/** Database row -> the shape the UI uses. The invoice number doubles as its id (it is unique per user and is what the URLs use). */
export function toUiInvoice(row: Row, today = todayISO()): Invoice {
  const dueDate = iso(row.dueDate)
  // "sent" and past its due date is shown as overdue, so nothing has to flip the status in the database.
  const status = row.status === "sent" && dueDate < today ? "overdue" : row.status
  return {
    id: row.number,
    publicId: row.publicId,
    clientId: row.clientId,
    issueDate: iso(row.issueDate),
    dueDate,
    paidDate: row.paidDate ? iso(row.paidDate) : undefined,
    status,
    amount: row.amount,
    notes: row.notes ?? undefined,
    lineItems: row.lineItems.map(
      (li): InvoiceLineItem => ({
        description: li.description,
        hsn: li.hsn ?? undefined,
        quantity: Number(li.quantity),
        ratePaise: li.ratePaise,
        discountPercent: Number(li.discountPercent),
        gstPercent: li.gstPercent,
      })
    ),
  }
}

export async function loadUserData(userId: string) {
  const [clients, invoices] = await Promise.all([
    db.client.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      select: { id: true, name: true, email: true, phone: true, gstin: true, state: true },
    }),
    db.invoice.findMany({
      where: { userId },
      include: invoiceInclude,
      orderBy: [{ issueDate: "desc" }, { number: "desc" }],
    }),
  ])
  const today = todayISO()
  return { clients: clients as Client[], invoices: invoices.map((r) => toUiInvoice(r, today)) }
}
