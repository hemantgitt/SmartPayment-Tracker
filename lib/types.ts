// Shared types. Everything here is stored in the database; see lib/invoice-queries.ts and lib/data-helpers.ts.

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

/** Invoice defaults from Settings (Invoice tab). */
export type InvoiceSettings = {
  /** Invoice numbers look like <prefix>-<year>-<4 digits>. */
  prefix: string
  dueDays: number
  defaultGst: number
  notes: string
}
