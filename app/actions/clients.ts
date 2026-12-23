"use server"

import { revalidatePath } from "next/cache"

import { auth } from "@/auth"
import { db } from "@/lib/db"
import {
  normalizePhone,
  validateClient,
  type ClientFormValues,
} from "@/lib/client-validation"

export type ClientResult = { ok: true } | { ok: false; error: string }

async function requireUserId() {
  const session = await auth()
  return session?.user?.id ?? null
}

function clean(input: ClientFormValues): ClientFormValues {
  return {
    name: input.name.trim(),
    email: input.email.trim(),
    phone: normalizePhone(input.phone),
    gstin: input.gstin.trim().toUpperCase(),
    state: input.state,
  }
}

export async function createClientAction(input: ClientFormValues): Promise<ClientResult> {
  const userId = await requireUserId()
  if (!userId) return { ok: false, error: "You're signed out. Please log in again." }
  const data = clean(input)
  const errors = validateClient(data)
  if (Object.keys(errors).length > 0) return { ok: false, error: Object.values(errors)[0]! }

  try {
    await db.client.create({ data: { userId, ...data } })
    revalidatePath("/", "layout") // the clients list lives in the app layout, shared by every page
    return { ok: true }
  } catch (e) {
    console.error("[clients] create failed:", e)
    return { ok: false, error: "Couldn't add the client. Please try again." }
  }
}

export async function updateClientAction(
  id: string,
  input: ClientFormValues
): Promise<ClientResult> {
  const userId = await requireUserId()
  if (!userId) return { ok: false, error: "You're signed out. Please log in again." }
  const data = clean(input)
  const errors = validateClient(data)
  if (Object.keys(errors).length > 0) return { ok: false, error: Object.values(errors)[0]! }

  try {
    // userId in the filter: nobody can edit another user's client.
    const { count } = await db.client.updateMany({ where: { id, userId }, data })
    if (count === 0) return { ok: false, error: "Client not found." }
    revalidatePath("/", "layout") // the clients list lives in the app layout, shared by every page
    return { ok: true }
  } catch (e) {
    console.error("[clients] update failed:", e)
    return { ok: false, error: "Couldn't save the client. Please try again." }
  }
}

export async function deleteClientAction(id: string): Promise<ClientResult> {
  const userId = await requireUserId()
  if (!userId) return { ok: false, error: "You're signed out. Please log in again." }

  try {
    const owned = await db.client.findFirst({ where: { id, userId }, select: { id: true } })
    if (!owned) return { ok: false, error: "Client not found." }
    const invoices = await db.invoice.count({ where: { clientId: id, userId } })
    if (invoices > 0)
      return {
        ok: false,
        error: `This client has ${invoices} invoice${invoices === 1 ? "" : "s"}, so it can't be deleted.`,
      }
    await db.client.delete({ where: { id } })
    revalidatePath("/", "layout") // the clients list lives in the app layout, shared by every page
    return { ok: true }
  } catch (e) {
    console.error("[clients] delete failed:", e)
    return { ok: false, error: "Couldn't delete the client. Please try again." }
  }
}
