import { calculateInvoice } from "./invoice-calc"
import { todayISO } from "./today"
import type {
  Business,
  Client,
  Invoice,
  InvoiceLineItem,
  InvoiceSettings,
  InvoiceStatus,
} from "./types"

// Pure lookups and totals over the signed-in user's own invoices and clients (loaded from the database).

const MONTH_LABELS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]

const dayDiff = (fromISO: string, toISO: string) =>
  Math.round(
    (new Date(toISO + "T00:00:00").getTime() - new Date(fromISO + "T00:00:00").getTime()) / 86400000
  )

/** Same state as the business -> CGST + SGST, otherwise IGST. */
export const isIntraState = (client: Pick<Client, "state">, business: Pick<Business, "state">) =>
  client.state === business.state

/** Line items to show for an invoice (older invoices without items show one line that adds up to the total). */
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

/** Total payable (paise) for an invoice, using the CGST/SGST vs IGST rule for its client. */
export function invoiceTotalPaise(inv: Invoice, client: Client | undefined, business: Pick<Business, "state">) {
  return calculateInvoice(getInvoiceLineItems(inv), client ? isIntraState(client, business) : false).totalPaise
}

export function makeHelpers(
  invoices: Invoice[],
  clients: Client[],
  business: Business,
  settings: InvoiceSettings,
  today = todayISO()
) {
  const sum = (list: Invoice[]) => list.reduce((t, i) => t + i.amount, 0)
  const byStatus = (s: InvoiceStatus) => invoices.filter((i) => i.status === s)

  const getClient = (id: string) => clients.find((c) => c.id === id)
  const getClientName = (id: string) => getClient(id)?.name ?? "Unknown client"
  const getInvoice = (id: string) => invoices.find((i) => i.id === id)
  const daysFromToday = (iso: string) => dayDiff(today, iso)

  /** Next free number in the <prefix>-<year>-<4 digits> sequence (the server re-checks when saving). */
  function getNextInvoiceNumber(year = Number(today.slice(0, 4)), prefixOverride?: string) {
    const prefix = `${prefixOverride || settings.prefix}-${year}-`
    const last = invoices
      .filter((i) => i.id.startsWith(prefix))
      .reduce((max, i) => Math.max(max, Number(i.id.slice(prefix.length)) || 0), 0)
    return `${prefix}${String(last + 1).padStart(4, "0")}`
  }

  /** Overdue invoices, longest overdue first, with how many days late they are. */
  function getOverdueInvoices() {
    return byStatus("overdue")
      .map((i) => ({ ...i, daysLate: Math.max(1, dayDiff(i.dueDate, today)) }))
      .sort((a, b) => b.daysLate - a.daysLate)
  }

  function getDashboardStats() {
    const t = (s: InvoiceStatus) => ({ amount: sum(byStatus(s)), count: byStatus(s).length })
    return { revenue: t("paid"), pending: t("sent"), overdue: t("overdue") }
  }

  /** The last `n` months ending with this month. Drafts aren't billed, so they don't count. */
  function getMonthlyData(n = 6) {
    const [y, m] = today.split("-").map(Number)
    return Array.from({ length: n }, (_, k) => {
      const d = new Date(y, m - 1 - (n - 1 - k), 1)
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`
      const inMonth = invoices.filter((i) => i.status !== "draft" && i.issueDate.startsWith(key))
      return {
        month: MONTH_LABELS[d.getMonth()],
        invoiced: sum(inMonth),
        collected: sum(inMonth.filter((i) => i.status === "paid")),
      }
    })
  }

  return {
    today,
    invoices,
    clients,
    business,
    settings,
    isIntraState: (client: Pick<Client, "state">) => isIntraState(client, business),
    getClient,
    getClientName,
    getInvoice,
    daysFromToday,
    getNextInvoiceNumber,
    getOverdueInvoices,
    getDashboardStats,
    getMonthlyData,
  }
}

export type DataHelpers = ReturnType<typeof makeHelpers>
