import { db } from "@/lib/db"
import { todayISO } from "@/lib/today"
import type { Business, Client, Invoice, InvoiceLineItem, InvoiceSettings } from "@/lib/types"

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

type BusinessRow = {
  name: string
  logo: string
  email: string
  phone: string
  address: string
  gstin: string
  state: string
  accountName: string
  bankName: string
  accountNumber: string
  ifsc: string
  upiId: string
  invoicePrefix: string
  dueDays: number
  defaultGst: number
  defaultNotes: string
}

/** Business row (Settings) -> the business and invoice defaults the UI uses. */
export function toUiBusiness(
  row: BusinessRow | null,
  fallback: { name: string; email: string; phone: string }
): { business: Business; settings: InvoiceSettings } {
  return {
    business: {
      name: row?.name || fallback.name,
      logo: row?.logo ?? "",
      email: row?.email || fallback.email,
      phone: row?.phone || fallback.phone,
      address: row?.address ?? "",
      gstin: row?.gstin ?? "",
      state: row?.state ?? "",
      bank: {
        accountName: row?.accountName ?? "",
        bankName: row?.bankName ?? "",
        accountNumber: row?.accountNumber ?? "",
        ifsc: row?.ifsc ?? "",
      },
      upiId: row?.upiId ?? "",
    },
    settings: {
      prefix: row?.invoicePrefix || "INV",
      dueDays: row?.dueDays ?? 15,
      defaultGst: row?.defaultGst ?? 18,
      notes: row?.defaultNotes ?? "",
    },
  }
}

export async function loadUserData(userId: string) {
  const [user, businessRow, clients, invoices] = await Promise.all([
    db.user.findUnique({ where: { id: userId }, select: { name: true, email: true, phone: true } }),
    db.business.findUnique({ where: { userId } }),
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
  return {
    clients: clients as Client[],
    invoices: invoices.map((r) => toUiInvoice(r, today)),
    ...toUiBusiness(businessRow, {
      name: user?.name ?? "",
      email: user?.email ?? "",
      phone: user?.phone ?? "",
    }),
  }
}
