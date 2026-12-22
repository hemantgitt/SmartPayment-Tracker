import type { Metadata } from "next"

import { ClientsView } from "@/components/clients/clients-view"
import { SiteHeader } from "@/components/site-header"

export const metadata: Metadata = { title: "Clients" }

export default function ClientsPage() {
  return (
    <>
      <SiteHeader title="Clients" />
      <div className="flex flex-1 flex-col gap-4 p-4 lg:p-6">
        <ClientsView />
      </div>
    </>
  )
}
