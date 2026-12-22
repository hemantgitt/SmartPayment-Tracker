import { INDIAN_STATES } from "@/lib/mock-data"

export type ClientFormValues = {
  name: string
  email: string
  phone: string
  gstin: string
  state: string
}

export type ClientFormErrors = Partial<Record<keyof ClientFormValues, string>>

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
const PHONE_RE = /^[6-9]\d{9}$/
const GSTIN_RE = /^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/

/** "+91 98200-12345" -> "9820012345" */
export function normalizePhone(raw: string) {
  const digits = raw.replace(/\D/g, "")
  return digits.length === 12 && digits.startsWith("91") ? digits.slice(2) : digits
}

export function formatPhone(phone: string) {
  return phone.length === 10 ? `+91 ${phone.slice(0, 5)} ${phone.slice(5)}` : phone
}

export function validateClient(v: ClientFormValues): ClientFormErrors {
  const errors: ClientFormErrors = {}

  if (v.name.trim().length < 2) errors.name = "Enter the client's name (at least 2 characters)."

  if (!v.email.trim()) errors.email = "Email is required."
  else if (!EMAIL_RE.test(v.email.trim())) errors.email = "Enter a valid email address."

  if (!v.phone.trim()) errors.phone = "Phone number is required."
  else if (normalizePhone(v.phone).length !== 10)
    errors.phone = "Phone number must be exactly 10 digits."
  else if (!PHONE_RE.test(normalizePhone(v.phone)))
    errors.phone = "Mobile number should start with 6, 7, 8 or 9."

  if (!v.state) errors.state = "Select a state."

  const gstin = v.gstin.trim().toUpperCase()
  if (gstin) {
    const code = INDIAN_STATES.find((s) => s.name === v.state)?.code
    if (!GSTIN_RE.test(gstin)) errors.gstin = "Enter a valid 15-character GSTIN, e.g. 27AABCR1234M1Z5."
    else if (code && !gstin.startsWith(code))
      errors.gstin = `GSTIN should start with ${code} for ${v.state}.`
  }

  return errors
}
