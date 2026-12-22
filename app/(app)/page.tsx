import type { Metadata } from "next"

import { MonthlyChart } from "@/components/chart-area-interactive"
import { RecentInvoices } from "@/components/recent-invoices"
import { SectionCards } from "@/components/section-cards"
import { SiteHeader } from "@/components/site-header"

export const metadata: Metadata = { title: "Dashboard" }

export default function DashboardPage() {
  return (
    <>
      <SiteHeader title="Dashboard" />
      <div className="flex flex-1 flex-col">
        <div className="@container/main flex flex-1 flex-col gap-2">
          <div className="flex flex-col gap-3 py-3 md:gap-6 md:py-6">
            <SectionCards />
            <div className="px-4 lg:px-6">
              <MonthlyChart />
            </div>
            <div className="px-4 lg:px-6">
              <RecentInvoices />
            </div>
          </div>
        </div>
      </div>
    </>
  )
}
