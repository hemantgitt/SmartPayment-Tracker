import type { Metadata } from "next"
import { redirect } from "next/navigation"

import { auth } from "@/auth"
import { ClientsView } from "@/components/clients/clients-view"
import { SiteHeader } from "@/components/site-header"
import { db } from "@/lib/db"

export const metadata: Metadata = { title: "Clients" }

export default async function ClientsPage() {
  const session = await auth()
  if (!session?.user?.id) redirect("/login")
  const userId = session.user.id

  const [rows, unpaid] = await Promise.all([
    db.client.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      select: { id: true, name: true, email: true, phone: true, gstin: true, state: true },
    }),
    // Pending = what the client still owes: sent + overdue invoices.
    db.invoice.groupBy({
      by: ["clientId"],
      where: { userId, status: { in: ["sent", "overdue"] } },
      _sum: { amount: true },
    }),
  ])
  const pending = Object.fromEntries(unpaid.map((g) => [g.clientId, g._sum.amount ?? 0]))

  return (
    <>
      <SiteHeader title="Clients" />
      <div className="flex flex-1 flex-col gap-4 p-4 lg:p-6">
        <ClientsView clients={rows} pending={pending} />
      </div>
    </>
  )
}
