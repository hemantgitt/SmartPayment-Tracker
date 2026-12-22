import { GST_RATES } from "./invoice-calc.ts"
import { INDIAN_STATES } from "./mock-data.ts"

export type SettingsFormValues = {
  // Business
  name: string
  logo: string // data URL or ""
  gstin: string
  address: string
  state: string
  // Bank & UPI
  accountName: string
  bankName: string
  accountNumber: string
  ifsc: string
  upiId: string
  // Invoice
  prefix: string
  dueDays: string
  defaultGst: string
  notes: string
}

export type SettingsErrors = Partial<Record<keyof SettingsFormValues, string>>

export type SettingsTab = "business" | "bank" | "invoice"

export const TAB_FIELDS: Record<SettingsTab, (keyof SettingsFormValues)[]> = {
  business: ["name", "logo", "gstin", "address", "state"],
  bank: ["accountName", "bankName", "accountNumber", "ifsc", "upiId"],
  invoice: ["prefix", "dueDays", "defaultGst", "notes"],
}

export const NOTES_MAX = 500
export const LOGO_MAX_BYTES = 1024 * 1024
export const LOGO_TYPES = ["image/png", "image/jpeg", "image/webp"]

const GSTIN_RE = /^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/
const IFSC_RE = /^[A-Z]{4}0[A-Z0-9]{6}$/
const ACCOUNT_RE = /^\d{9,18}$/
const UPI_RE = /^[a-zA-Z0-9._-]{2,256}@[a-zA-Z]{2,64}$/
const PREFIX_RE = /^[A-Z0-9]{2,8}$/

/** Returns an error message for a bad logo file, or null if it's fine. */
export function validateLogoFile(file: { type: string; size: number }): string | null {
  if (!LOGO_TYPES.includes(file.type)) return "Use a PNG, JPG or WebP image."
  if (file.size > LOGO_MAX_BYTES) return "Logo must be under 1 MB."
  return null
}

export function validateSettings(v: SettingsFormValues): SettingsErrors {
  const e: SettingsErrors = {}

  // Business
  const name = v.name.trim()
  if (name.length < 2) e.name = "Enter your business name (at least 2 characters)."
  else if (name.length > 80) e.name = "Keep the name under 80 characters."

  if (!v.state) e.state = "Select your state."

  const gstin = v.gstin.trim().toUpperCase()
  if (!gstin) e.gstin = "GSTIN is required on a tax invoice."
  else if (!GSTIN_RE.test(gstin)) e.gstin = "Enter a valid 15-character GSTIN, e.g. 29AAAPJ1234A1Z5."
  else {
    const code = INDIAN_STATES.find((s) => s.name === v.state)?.code
    if (code && !gstin.startsWith(code)) e.gstin = `GSTIN should start with ${code} for ${v.state}.`
  }

  const address = v.address.trim()
  if (address.length < 10) e.address = "Enter your full address (at least 10 characters)."
  else if (address.length > 200) e.address = "Keep the address under 200 characters."

  // Bank & UPI
  if (v.accountName.trim().length < 2) e.accountName = "Enter the account holder's name."
  if (v.bankName.trim().length < 2) e.bankName = "Enter the bank name."
  if (!v.accountNumber.trim()) e.accountNumber = "Account number is required."
  else if (!ACCOUNT_RE.test(v.accountNumber.trim())) e.accountNumber = "Enter 9–18 digits, no spaces."
  const ifsc = v.ifsc.trim().toUpperCase()
  if (!ifsc) e.ifsc = "IFSC is required."
  else if (!IFSC_RE.test(ifsc)) e.ifsc = "Enter a valid IFSC, e.g. HDFC0000123."
  const upi = v.upiId.trim()
  if (upi && !UPI_RE.test(upi)) e.upiId = "Enter a valid UPI ID, e.g. name@okhdfcbank."

  // Invoice
  const prefix = v.prefix.trim().toUpperCase()
  if (!prefix) e.prefix = "Enter a prefix."
  else if (!PREFIX_RE.test(prefix)) e.prefix = "Use 2–8 letters or digits."

  const days = v.dueDays.trim()
  if (!/^\d+$/.test(days)) e.dueDays = "Enter a whole number of days."
  else if (Number(days) > 365) e.dueDays = "Must be 365 days or fewer."

  if (!(GST_RATES as readonly number[]).includes(Number(v.defaultGst))) e.defaultGst = "Choose 0, 5, 18 or 40%."

  if (v.notes.length > NOTES_MAX) e.notes = `Keep notes under ${NOTES_MAX} characters.`

  return e
}

/** First tab (in display order) that has an error, or null. */
export function firstTabWithError(e: SettingsErrors): SettingsTab | null {
  return (Object.keys(TAB_FIELDS) as SettingsTab[]).find((t) => tabHasError(e, t)) ?? null
}

export function tabHasError(e: SettingsErrors, tab: SettingsTab) {
  return TAB_FIELDS[tab].some((f) => !!e[f])
}

export type GstinStatus =
  | { kind: "empty" }
  | { kind: "typing"; length: number }
  | { kind: "invalid-format" }
  | { kind: "state-mismatch"; code: string; state: string }
  | { kind: "ok"; state: string }

/** Live GSTIN feedback: format first, then whether its first two digits match the chosen state. */
export function gstinStatus(gstin: string, state: string): GstinStatus {
  const g = gstin.trim().toUpperCase()
  if (!g) return { kind: "empty" }
  if (g.length < 15) return { kind: "typing", length: g.length }
  if (!GSTIN_RE.test(g)) return { kind: "invalid-format" }
  const code = INDIAN_STATES.find((s) => s.name === state)?.code
  if (code && !g.startsWith(code)) return { kind: "state-mismatch", code, state }
  return { kind: "ok", state }
}
