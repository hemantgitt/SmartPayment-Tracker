"use server"

import { revalidatePath } from "next/cache"

import { auth } from "@/auth"
import { db } from "@/lib/db"
import { validateSettings, type SettingsFormValues } from "@/lib/settings-validation"

export type SettingsResult = { ok: true } | { ok: false; error: string }

// A logo is resized in the browser first; this only stops oversized data reaching the database.
const MAX_LOGO_CHARS = 700_000

export async function saveSettingsAction(input: SettingsFormValues): Promise<SettingsResult> {
  const session = await auth()
  const userId = session?.user?.id
  if (!userId) return { ok: false, error: "You're signed out. Please log in again." }

  if (Object.keys(validateSettings(input)).length > 0)
    return { ok: false, error: "Fix the highlighted fields to save." }
  if (input.logo && (!/^data:image\//.test(input.logo) || input.logo.length > MAX_LOGO_CHARS))
    return { ok: false, error: "That logo is too large. Try a smaller image." }

  const data = {
    name: input.name.trim(),
    logo: input.logo,
    gstin: input.gstin.trim().toUpperCase(),
    address: input.address.trim(),
    state: input.state,
    accountName: input.accountName.trim(),
    bankName: input.bankName.trim(),
    accountNumber: input.accountNumber.trim(),
    ifsc: input.ifsc.trim().toUpperCase(),
    upiId: input.upiId.trim(),
    invoicePrefix: input.prefix.trim().toUpperCase(),
    dueDays: Number(input.dueDays),
    defaultGst: Number(input.defaultGst),
    defaultNotes: input.notes.trim(),
  }

  try {
    const user = await db.user.findUnique({ where: { id: userId }, select: { email: true, phone: true } })
    if (!user) return { ok: false, error: "Account not found." }
    await db.business.upsert({
      where: { userId },
      update: data,
      create: { userId, email: user.email, phone: user.phone, ...data },
    })
    revalidatePath("/", "layout") // invoices, previews and the public pages all show the business
    return { ok: true }
  } catch (e) {
    console.error("[settings] save failed:", e)
    return { ok: false, error: "Couldn't save your settings. Please try again." }
  }
}
