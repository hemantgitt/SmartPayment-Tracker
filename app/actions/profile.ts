"use server"

import { auth } from "@/auth"
import { db } from "@/lib/db"

export type ProfileResult = { ok: true } | { ok: false; error: string }

const MAX_IMAGE_CHARS = 400_000 // ~300 KB of base64; the dialog shrinks photos to 256px first

export async function updateProfileAction(input: {
  name: string
  phone: string
  image: string
}): Promise<ProfileResult> {
  const session = await auth()
  if (!session?.user?.id) return { ok: false, error: "You're signed out. Please log in again." }

  const name = input.name.trim()
  const phone = input.phone.trim()
  if (name.length < 2) return { ok: false, error: "Enter your name." }
  if (!/^\d{10}$/.test(phone)) return { ok: false, error: "Enter a 10-digit mobile number." }
  if (input.image && (!/^data:image\//.test(input.image) || input.image.length > MAX_IMAGE_CHARS))
    return { ok: false, error: "That photo is too large. Try a smaller image." }

  try {
    await db.user.update({
      where: { id: session.user.id },
      data: { name, phone, image: input.image },
    })
    return { ok: true }
  } catch (e) {
    console.error("[profile] update failed:", e)
    return { ok: false, error: "Couldn't save your profile. Please try again." }
  }
}
