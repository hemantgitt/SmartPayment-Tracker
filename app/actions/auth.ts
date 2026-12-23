"use server"

import { createHash, randomBytes } from "node:crypto"
import bcrypt from "bcryptjs"
import { headers } from "next/headers"
import { AuthError } from "next-auth"

import { signIn, signOut } from "@/auth"
import { db } from "@/lib/db"
import { loginSchema, normalizeEmail, PASSWORD_MIN, validateSignup, type SignupErrors } from "@/lib/auth-validation"
import { sendEmail } from "@/lib/email"
import { googleClientId, googleClientSecret } from "@/lib/google-env"

export type AuthResult = { ok: true } | { ok: false; error?: string; fields?: SignupErrors }

export async function loginAction(raw: { email: string; password: string }): Promise<AuthResult> {
  const parsed = loginSchema(raw)
  if (!parsed.ok) return { ok: false, error: "Enter a valid email and a password of at least 8 characters." }
  try {
    await signIn("credentials", { email: parsed.email, password: parsed.password, redirect: false })
    return { ok: true }
  } catch (e) {
    // Only a real wrong-credentials result is "incorrect"; anything else (database, secret) is ours.
    if (e instanceof AuthError && e.type === "CredentialsSignin")
      return { ok: false, error: "Incorrect email or password." }
    console.error("[auth] login failed:", e)
    return { ok: false, error: "Something went wrong on our side. Please try again in a moment." }
  }
}

export async function signupAction(raw: {
  name: string
  email: string
  password: string
  confirm: string
  terms: boolean
  adult: boolean
}): Promise<AuthResult> {
  const { name, email, password, errors } = validateSignup(raw)
  if (Object.keys(errors).length) return { ok: false, fields: errors }

  try {
    if (await db.user.findUnique({ where: { email } }))
      return { ok: false, fields: { email: "An account with this email already exists." } }

    const passwordHash = await bcrypt.hash(password, 12)
    await db.user.create({
      data: {
        name,
        email,
        passwordHash,
        // Every account starts with an empty business that Settings fills in.
        business: { create: { name: `${name}'s business`, email } },
      },
    })
    // No automatic sign-in: the user lands on the login page and signs in with the new credentials.
    return { ok: true }
  } catch (e) {
    console.error("[auth] signup failed:", e)
    return { ok: false, error: "Couldn't create your account. Please try again." }
  }
}

/** Starts Google sign-in; Auth.js redirects the browser to Google and back to the dashboard. */
export async function googleLoginAction(): Promise<{ ok: false; error: string }> {
  if (!googleClientId || !googleClientSecret)
    return { ok: false, error: "Google sign-in isn't set up yet." }
  await signIn("google", { redirectTo: "/" }) // throws a redirect, so nothing below runs
  return { ok: false, error: "Couldn't start Google sign-in." }
}

export async function logoutAction() {
  await signOut({ redirect: false })
}

const sha256 = (v: string) => createHash("sha256").update(v).digest("hex")
const RESET_MINUTES = 60

/** Always answers "ok" so nobody can use this form to find out which emails have an account. */
export async function requestPasswordResetAction(rawEmail: string): Promise<{ ok: true } | { ok: false; error: string }> {
  const email = normalizeEmail(rawEmail)
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return { ok: false, error: "Enter a valid email address." }
  try {
    const user = await db.user.findUnique({ where: { email }, select: { id: true } })
    if (user) {
      const token = randomBytes(32).toString("hex")
      await db.user.update({
        where: { id: user.id },
        data: { resetTokenHash: sha256(token), resetExpiresAt: new Date(Date.now() + RESET_MINUTES * 60_000) },
      })
      const h = await headers()
      const host = h.get("host") ?? "localhost:3000"
      const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https")
      const link = `${proto}://${host}/reset-password?token=${token}`
      await sendEmail({
        to: email,
        subject: "Reset your Paylane password",
        html: `<p>We got a request to reset your password.</p><p><a href="${link}">Choose a new password</a></p><p>This link works for ${RESET_MINUTES} minutes. If you didn't ask for it, you can ignore this email.</p>`,
      })
    }
    return { ok: true }
  } catch (e) {
    console.error("[auth] reset request failed:", e)
    return { ok: false, error: "Something went wrong. Please try again." }
  }
}

export async function resetPasswordAction(input: {
  token: string
  password: string
  confirm: string
}): Promise<{ ok: true } | { ok: false; error: string }> {
  if (input.password.length < PASSWORD_MIN)
    return { ok: false, error: `Password must be at least ${PASSWORD_MIN} characters.` }
  if (input.password.length > 72) return { ok: false, error: "Password must be 72 characters or fewer." }
  if (input.password !== input.confirm) return { ok: false, error: "Passwords don't match." }
  try {
    const user = await db.user.findUnique({ where: { resetTokenHash: sha256(input.token) } })
    if (!user?.resetExpiresAt || user.resetExpiresAt < new Date())
      return { ok: false, error: "This reset link is invalid or has expired. Request a new one." }
    await db.user.update({
      where: { id: user.id },
      // One use only: the token is cleared together with the password change.
      data: { passwordHash: await bcrypt.hash(input.password, 12), resetTokenHash: null, resetExpiresAt: null },
    })
    return { ok: true }
  } catch (e) {
    console.error("[auth] reset failed:", e)
    return { ok: false, error: "Couldn't reset your password. Please try again." }
  }
}
