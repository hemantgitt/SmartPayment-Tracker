"use server"

import bcrypt from "bcryptjs"
import { AuthError } from "next-auth"

import { signIn, signOut } from "@/auth"
import { db } from "@/lib/db"
import { loginSchema, validateSignup, type SignupErrors } from "@/lib/auth-validation"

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

export async function logoutAction() {
  await signOut({ redirect: false })
}
