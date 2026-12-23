// Shared by the server actions and the Auth.js credentials check.
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

export const PASSWORD_MIN = 8

export const normalizeEmail = (v: unknown) => String(v ?? "").trim().toLowerCase()

export function loginSchema(raw: Record<string, unknown>) {
  const email = normalizeEmail(raw.email)
  const password = String(raw.password ?? "")
  if (!EMAIL_RE.test(email) || password.length < PASSWORD_MIN) return { ok: false as const }
  return { ok: true as const, email, password }
}

export type SignupErrors = Partial<Record<"name" | "email" | "password" | "confirm" | "terms" | "adult", string>>

export function validateSignup(raw: Record<string, unknown>) {
  const name = String(raw.name ?? "").trim()
  const email = normalizeEmail(raw.email)
  const password = String(raw.password ?? "")
  const confirm = String(raw.confirm ?? "")
  const errors: SignupErrors = {}
  if (raw.terms !== true) errors.terms = "Accept the Terms & Conditions to continue."
  if (raw.adult !== true) errors.adult = "You must confirm that you are 18 or older."
  if (name.length < 2) errors.name = "Enter your full name."
  if (!EMAIL_RE.test(email)) errors.email = "Enter a valid email address."
  if (password.length < PASSWORD_MIN) errors.password = `Password must be at least ${PASSWORD_MIN} characters.`
  else if (password.length > 72) errors.password = "Password must be 72 characters or fewer."
  if (!errors.password && password !== confirm) errors.confirm = "Passwords don't match."
  return { name, email, password, errors }
}
