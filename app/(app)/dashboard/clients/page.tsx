import type { Metadata } from "next"

import { ClientsView } from "@/components/clients/clients-view"
import { SiteHeader } from "@/components/site-header"

export const metadata: Metadata = { title: "Clients" }

// No data fetching here: the app layout already loaded this user's clients and invoices.
export default function ClientsPage() {
  return (
    <>
      {/* App bar for phones/tablets; from xl the in-page title replaces it. */}
      <div className="contents xl:hidden">
        <SiteHeader title="Clients" showNewInvoice={false} hideSearch />
      </div>
      <div className="mx-auto flex w-full max-w-[1400px] flex-1 flex-col gap-4 p-4 lg:px-6 lg:py-6">
        <ClientsView />
      </div>
    </>
  )
}
