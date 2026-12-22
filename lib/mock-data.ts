// All mock data for the Smart Invoice tracker lives here (UI only, no backend yet).

export type InvoiceStatus = "paid" | "pending" | "overdue"

export type Client = { id: string; name: string; email: string }

export type Invoice = {
  id: string
  clientId: string
  issueDate: string // ISO yyyy-mm-dd
  dueDate: string
  amount: number // INR
  status: InvoiceStatus
}

export const currentUser = {
  name: "Hemant Jha",
  email: "hemant@example.com",
  avatar: "",
}

export const clients: Client[] = [
  { id: "c1", name: "Reliance Retail", email: "accounts@reliance-retail.example" },
  { id: "c2", name: "Tata Digital", email: "billing@tatadigital.example" },
  { id: "c3", name: "Infosys BPM", email: "ap@infosysbpm.example" },
  { id: "c4", name: "Zomato Labs", email: "finance@zomatolabs.example" },
  { id: "c5", name: "Flipkart Seller Hub", email: "payables@flipkart.example" },
  { id: "c6", name: "Paytm Services", email: "invoices@paytm.example" },
  { id: "c7", name: "Mahindra Logistics", email: "ap@mahindralogistics.example" },
  { id: "c8", name: "Nykaa Fashion", email: "vendors@nykaa.example" },
]

export const invoices: Invoice[] = [
  { id: "INV-1001", clientId: "c1", issueDate: "2026-07-05", dueDate: "2026-07-20", amount: 185000, status: "paid" },
  { id: "INV-1002", clientId: "c2", issueDate: "2026-07-12", dueDate: "2026-07-27", amount: 92000, status: "paid" },
  { id: "INV-1003", clientId: "c3", issueDate: "2026-07-22", dueDate: "2026-08-06", amount: 140000, status: "paid" },
  { id: "INV-1004", clientId: "c4", issueDate: "2026-08-03", dueDate: "2026-08-18", amount: 210000, status: "paid" },
  { id: "INV-1005", clientId: "c1", issueDate: "2026-08-14", dueDate: "2026-08-29", amount: 125000, status: "paid" },
  { id: "INV-1006", clientId: "c5", issueDate: "2026-08-25", dueDate: "2026-09-09", amount: 64000, status: "paid" },
  { id: "INV-1007", clientId: "c2", issueDate: "2026-09-02", dueDate: "2026-09-17", amount: 178000, status: "paid" },
  { id: "INV-1008", clientId: "c6", issueDate: "2026-09-15", dueDate: "2026-09-30", amount: 96500, status: "paid" },
  { id: "INV-1009", clientId: "c3", issueDate: "2026-09-28", dueDate: "2026-10-13", amount: 152000, status: "paid" },
  { id: "INV-1010", clientId: "c1", issueDate: "2026-10-04", dueDate: "2026-10-19", amount: 230000, status: "paid" },
  { id: "INV-1011", clientId: "c7", issueDate: "2026-10-13", dueDate: "2026-10-28", amount: 84000, status: "overdue" },
  { id: "INV-1012", clientId: "c4", issueDate: "2026-10-24", dueDate: "2026-11-08", amount: 118000, status: "paid" },
  { id: "INV-1013", clientId: "c5", issueDate: "2026-11-02", dueDate: "2026-11-17", amount: 72000, status: "overdue" },
  { id: "INV-1014", clientId: "c2", issueDate: "2026-11-11", dueDate: "2026-11-26", amount: 205000, status: "paid" },
  { id: "INV-1015", clientId: "c8", issueDate: "2026-11-20", dueDate: "2026-12-05", amount: 56000, status: "overdue" },
  { id: "INV-1016", clientId: "c6", issueDate: "2026-11-27", dueDate: "2026-12-12", amount: 134000, status: "paid" },
  { id: "INV-1017", clientId: "c3", issueDate: "2026-12-03", dueDate: "2026-12-18", amount: 98000, status: "paid" },
  { id: "INV-1018", clientId: "c1", issueDate: "2026-12-08", dueDate: "2027-01-07", amount: 260000, status: "pending" },
  { id: "INV-1019", clientId: "c4", issueDate: "2026-12-15", dueDate: "2026-12-30", amount: 145000, status: "pending" },
  { id: "INV-1020", clientId: "c7", issueDate: "2026-12-19", dueDate: "2027-01-18", amount: 88000, status: "pending" },
  { id: "INV-1021", clientId: "c2", issueDate: "2026-12-21", dueDate: "2027-01-05", amount: 175000, status: "pending" },
]

// ---- Derived values (computed from the data above so everything stays consistent) ----

export function getClientName(id: string) {
  return clients.find((c) => c.id === id)?.name ?? "Unknown client"
}

const sum = (list: Invoice[]) => list.reduce((t, i) => t + i.amount, 0)
const byStatus = (s: InvoiceStatus) => invoices.filter((i) => i.status === s)

export const dashboardStats = {
  revenue: { amount: sum(byStatus("paid")), count: byStatus("paid").length },
  pending: { amount: sum(byStatus("pending")), count: byStatus("pending").length },
  overdue: { amount: sum(byStatus("overdue")), count: byStatus("overdue").length },
  clients: {
    total: clients.length,
    billedRecently: new Set(
      invoices.filter((i) => i.issueDate >= "2026-10-01").map((i) => i.clientId)
    ).size,
  },
}

const MONTHS = ["2026-07", "2026-08", "2026-09", "2026-10", "2026-11", "2026-12"]
const MONTH_LABELS = ["Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]

export const monthlyData = MONTHS.map((m, i) => {
  const inMonth = invoices.filter((inv) => inv.issueDate.startsWith(m))
  return {
    month: MONTH_LABELS[i],
    invoiced: sum(inMonth),
    collected: sum(inMonth.filter((inv) => inv.status === "paid")),
  }
})

export const recentInvoices = [...invoices]
  .sort((a, b) => b.issueDate.localeCompare(a.issueDate))
  .slice(0, 8)
