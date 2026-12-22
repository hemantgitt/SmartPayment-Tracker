import { calculateInvoice } from "./invoice-calc.ts"

// All mock data for the Paylane lives here (UI only, no backend yet).

export type InvoiceStatus = "draft" | "sent" | "paid" | "overdue"

export type Client = {
  id: string
  name: string
  email: string
  phone: string // 10-digit Indian mobile number
  gstin: string // 15-char GSTIN, or "" for unregistered clients
  state: string // one of INDIAN_STATES[].name
}

// GST state codes (first two digits of a GSTIN).
export const INDIAN_STATES = [
  { code: "07", name: "Delhi" },
  { code: "06", name: "Haryana" },
  { code: "24", name: "Gujarat" },
  { code: "27", name: "Maharashtra" },
  { code: "29", name: "Karnataka" },
  { code: "33", name: "Tamil Nadu" },
  { code: "36", name: "Telangana" },
  { code: "09", name: "Uttar Pradesh" },
  { code: "19", name: "West Bengal" },
]

export type InvoiceLineItem = {
  description: string
  /** HSN (goods) or SAC (services) code, optional. */
  hsn?: string
  quantity: number
  ratePaise: number
  discountPercent: number
  gstPercent: number
}

export type Invoice = {
  id: string
  /** Unguessable id used in the client-facing link /invoice/<publicId>. */
  publicId: string
  clientId: string
  issueDate: string // ISO yyyy-mm-dd
  dueDate: string
  amount: number // INR, whole rupees (the payable total)
  status: InvoiceStatus
  /** ISO date the invoice was paid (set when marked paid). */
  paidDate?: string
  // Only present on invoices created through the new-invoice form.
  lineItems?: InvoiceLineItem[]
  notes?: string
}

// The business issuing the invoices. Its state decides CGST + SGST vs IGST.
// Edited from /dashboard/settings; everything reads it at render time.
export type Business = {
  name: string
  /** Data URL of the uploaded logo, or "" for none. */
  logo: string
  email: string
  phone: string
  address: string
  gstin: string
  state: string
  bank: {
    accountName: string
    bankName: string
    accountNumber: string
    ifsc: string
  }
  /** Optional: "" hides the UPI block on invoices. */
  upiId: string
}

export const business: Business = {
  name: "Northwind Studio",
  logo: "",
  email: "hello@northwindstudio.example",
  phone: "9845012345",
  address: "42, 5th Cross, Indiranagar, Bengaluru, Karnataka 560038",
  gstin: "29AAAPJ1234A1Z5",
  state: "Karnataka",
  bank: {
    accountName: "Northwind Studio",
    bankName: "Sample Bank, Indiranagar branch",
    accountNumber: "100200300400",
    ifsc: "SAMP0001234",
  },
  upiId: "northwind@sampleupi",
}

/** Defaults applied when creating a new invoice. */
export const invoiceSettings = {
  /** Invoice numbers look like <prefix>-<year>-<4 digits>. */
  prefix: "INV",
  dueDays: 15,
  defaultGst: 18,
  notes: "",
}

export type InvoiceSettings = typeof invoiceSettings

export function updateBusiness(patch: Partial<Omit<Business, "bank">> & { bank?: Partial<Business["bank"]> }) {
  const { bank, ...rest } = patch
  Object.assign(business, rest)
  if (bank) Object.assign(business.bank, bank)
}

export function updateInvoiceSettings(patch: Partial<InvoiceSettings>) {
  Object.assign(invoiceSettings, patch)
}

export const currentUser = {
  name: "Hemant Jha",
  email: "hemant@example.com",
  phone: "9845012345",
  avatar: "", // data URL of the uploaded photo, or "" for initials
}

/** Edited from the profile dialog. The email is fixed, so it isn't accepted here. */
export function updateCurrentUser(
  patch: Partial<Pick<typeof currentUser, "name" | "phone" | "avatar">>
) {
  Object.assign(currentUser, patch)
}

// Small demo data set: just enough to design with (every status, a few months, one unregistered client).
export const clients: Client[] = [
  { id: "c1", name: "Lotus Retail", email: "accounts@lotusretail.example", phone: "9820012345", gstin: "27AABCR1234M1Z5", state: "Maharashtra" },
  { id: "c2", name: "Meridian Digital", email: "billing@meridiandigital.example", phone: "9833098765", gstin: "27AAACT5678P1Z3", state: "Maharashtra" },
  { id: "c3", name: "Orchid BPM", email: "ap@orchidbpm.example", phone: "9845011223", gstin: "29AABCI9012D1Z7", state: "Karnataka" },
  { id: "c4", name: "Saffron Labs", email: "finance@saffronlabs.example", phone: "9810044556", gstin: "", state: "Haryana" },
]

const svc = (description: string, rupees: number, quantity = 1): InvoiceLineItem => ({
  description,
  hsn: "998314", // SAC: IT design and development services
  quantity,
  ratePaise: rupees * 100,
  discountPercent: 0,
  gstPercent: 18,
})

// Round rates; each invoice total is calculated from its items (same maths as the form).
const seedInvoices: Omit<Invoice, "publicId" | "amount">[] = [
  { id: "INV-2026-0001", clientId: "c1", issueDate: "2026-07-05", dueDate: "2026-07-20", status: "paid", paidDate: "2026-07-18", lineItems: [svc("Website design & development", 100000), svc("Brand identity kit", 50000)] },
  { id: "INV-2026-0002", clientId: "c2", issueDate: "2026-08-12", dueDate: "2026-08-27", status: "paid", paidDate: "2026-08-25", lineItems: [svc("Monthly SEO retainer", 40000, 2)] },
  { id: "INV-2026-0003", clientId: "c3", issueDate: "2026-09-22", dueDate: "2026-10-07", status: "paid", paidDate: "2026-10-05", lineItems: [svc("Mobile app UI design", 100000), svc("Design review workshop", 20000)] },
  { id: "INV-2026-0004", clientId: "c1", issueDate: "2026-10-04", dueDate: "2026-10-19", status: "paid", paidDate: "2026-10-17", lineItems: [svc("Backend API development", 150000), svc("Hosting setup", 40000)] },
  { id: "INV-2026-0005", clientId: "c4", issueDate: "2026-11-02", dueDate: "2026-11-17", status: "overdue", lineItems: [svc("Social media campaign", 60000)] },
  { id: "INV-2026-0006", clientId: "c2", issueDate: "2026-12-08", dueDate: "2027-01-07", status: "sent", lineItems: [svc("Website maintenance (annual)", 200000), svc("Content updates", 20000)] },
  { id: "INV-2026-0007", clientId: "c3", issueDate: "2026-12-15", dueDate: "2027-01-14", status: "sent", lineItems: [svc("Data dashboard build", 100000), svc("Team training", 25000)] },
  { id: "INV-2026-0008", clientId: "c4", issueDate: "2026-12-22", dueDate: "2027-01-21", status: "draft", lineItems: [svc("Logo refresh", 40000)] },
]

/** Stable per-invoice id for the seed data, so public links survive reloads. */
function seedPublicId(id: string) {
  let a = 0x811c9dc5
  let b = 0x01000193
  for (const ch of id) {
    a = Math.imul(a ^ ch.charCodeAt(0), 0x01000193)
    b = Math.imul(b + ch.charCodeAt(0), 0x85ebca6b) ^ (b >>> 13)
  }
  return (a >>> 0).toString(36).padStart(7, "0") + (b >>> 0).toString(36).padStart(7, "0")
}

export const invoices: Invoice[] = seedInvoices.map((i) => ({
  ...i,
  amount: calculateInvoice(i.lineItems ?? [], false).totalPaise / 100,
  publicId: seedPublicId(i.id),
}))

/** Next free number in the <prefix>-<year>-<4 digits> sequence. */
export function getNextInvoiceNumber(year = new Date().getFullYear()) {
  const prefix = `${invoiceSettings.prefix}-${year}-`
  const last = invoices
    .filter((i) => i.id.startsWith(prefix))
    .reduce((max, i) => Math.max(max, Number(i.id.slice(prefix.length)) || 0), 0)
  return `${prefix}${String(last + 1).padStart(4, "0")}`
}

/** Random, hard-to-guess id for a new invoice's public link. */
export function createPublicId() {
  return crypto.randomUUID().replace(/-/g, "").slice(0, 14)
}

// ---- Mutations: the in-memory stand-in for a backend (lives until a full page reload) ----

export function addInvoice(invoice: Omit<Invoice, "publicId">): Invoice {
  const created = { ...invoice, publicId: createPublicId() }
  invoices.push(created)
  return created
}

export function updateInvoice(id: string, patch: Partial<Omit<Invoice, "id" | "publicId">>) {
  const i = invoices.findIndex((inv) => inv.id === id)
  if (i === -1) return undefined
  invoices[i] = { ...invoices[i], ...patch }
  return invoices[i]
}

export function deleteInvoice(id: string) {
  const i = invoices.findIndex((inv) => inv.id === id)
  if (i !== -1) invoices.splice(i, 1)
}

export function addClient(values: Omit<Client, "id">): Client {
  const created = { id: `c${Date.now()}`, ...values }
  clients.unshift(created)
  return created
}

export function updateClient(id: string, values: Omit<Client, "id">) {
  const i = clients.findIndex((c) => c.id === id)
  if (i !== -1) clients[i] = { id, ...values }
}

export function deleteClient(id: string) {
  const i = clients.findIndex((c) => c.id === id)
  if (i !== -1) clients.splice(i, 1)
}

// ---- Lookups ----

export const getInvoice = (id: string) => invoices.find((i) => i.id === id)

/** What a client can open without logging in. Drafts haven't been sent, so they stay private. */
export const getPublicInvoice = (publicId: string) =>
  invoices.find((i) => i.publicId === publicId && i.status !== "draft")

export const getClient = (id: string) => clients.find((c) => c.id === id)

/** Same state as the business -> CGST + SGST, otherwise IGST. */
export const isIntraState = (client: Client) => client.state === business.state

/**
 * Line items to show for an invoice. Seed invoices only store a total, so they
 * are presented as a single 18% line that adds back up to that total.
 */
export function getInvoiceLineItems(inv: Invoice): InvoiceLineItem[] {
  if (inv.lineItems?.length) return inv.lineItems
  return [
    {
      description: "Professional services",
      quantity: 1,
      ratePaise: Math.round((inv.amount * 100) / 1.18),
      discountPercent: 0,
      gstPercent: 18,
    },
  ]
}

// ---- Derived values (computed from the data above so everything stays consistent) ----

export function getClientName(id: string) {
  return clients.find((c) => c.id === id)?.name ?? "Unknown client"
}

/** Unpaid amount (sent + overdue) owed by a client. */
export function getClientPending(clientId: string) {
  return invoices
    .filter((i) => i.clientId === clientId && (i.status === "sent" || i.status === "overdue"))
    .reduce((t, i) => t + i.amount, 0)
}

const sum = (list: Invoice[]) => list.reduce((t, i) => t + i.amount, 0)
const byStatus = (s: InvoiceStatus) => invoices.filter((i) => i.status === s)

// These are functions (not constants) so they always reflect the latest mock data.
export function getDashboardStats() {
  return {
    revenue: { amount: sum(byStatus("paid")), count: byStatus("paid").length },
    pending: { amount: sum(byStatus("sent")), count: byStatus("sent").length },
    overdue: { amount: sum(byStatus("overdue")), count: byStatus("overdue").length },
    clients: {
      total: clients.length,
      billedRecently: new Set(
        invoices.filter((i) => i.issueDate >= "2026-10-01").map((i) => i.clientId)
      ).size,
    },
  }
}

const MONTHS = ["2026-07", "2026-08", "2026-09", "2026-10", "2026-11", "2026-12"]
const MONTH_LABELS = ["Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]

export function getMonthlyData() {
  return MONTHS.map((m, i) => {
    // Drafts haven't been sent yet, so they don't count as invoiced.
    const inMonth = invoices.filter(
      (inv) => inv.status !== "draft" && inv.issueDate.startsWith(m)
    )
    return {
      month: MONTH_LABELS[i],
      invoiced: sum(inMonth),
      collected: sum(inMonth.filter((inv) => inv.status === "paid")),
    }
  })
}

export function getRecentInvoices() {
  return [...invoices]
    .filter((i) => i.status !== "draft")
    .sort((a, b) => b.issueDate.localeCompare(a.issueDate) || b.id.localeCompare(a.id))
    .slice(0, 8)
}

// ---- Dashboard widgets ----

/** Fixed "today" for the demo data, so day counts don't drift with the real clock. */
export const MOCK_TODAY = "2026-12-22"

const daysBetween = (fromISO: string, toISO: string) =>
  Math.round(
    (new Date(toISO + "T00:00:00").getTime() - new Date(fromISO + "T00:00:00").getTime()) /
      86400000
  )

/** Overdue invoices, longest overdue first, with how many days late they are. */
export function getOverdueInvoices() {
  return invoices
    .filter((i) => i.status === "overdue")
    .map((i) => ({ ...i, daysLate: Math.max(1, daysBetween(i.dueDate, MOCK_TODAY)) }))
    .sort((a, b) => b.daysLate - a.daysLate)
}

/** Sent invoices that are due next, soonest first. */
export function getUpcomingInvoices(limit = 3) {
  return invoices
    .filter((i) => i.status === "sent")
    .map((i) => ({ ...i, dueInDays: daysBetween(MOCK_TODAY, i.dueDate) }))
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
    .slice(0, limit)
}

/** Money split by status (drafts aren't billed yet, so they're left out). */
export function getStatusBreakdown() {
  return [
    { status: "paid", label: "Paid", amount: sum(byStatus("paid")), count: byStatus("paid").length },
    { status: "sent", label: "Pending", amount: sum(byStatus("sent")), count: byStatus("sent").length },
    { status: "overdue", label: "Overdue", amount: sum(byStatus("overdue")), count: byStatus("overdue").length },
  ]
}
