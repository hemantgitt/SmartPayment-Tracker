import type { Metadata } from "next"

import {
  NeedsAttention,
  StatusBreakdown,
  UpcomingDue,
} from "@/components/dashboard-widgets"
import { MobileHome } from "@/components/mobile-home"
import { MonthlyChart } from "@/components/chart-area-interactive"
import { RecentInvoices } from "@/components/recent-invoices"
import { SectionCards } from "@/components/section-cards"
import { SiteHeader } from "@/components/site-header"

export const metadata: Metadata = { title: "Dashboard" }

/*
 * Built to fit one screen: on wide displays the page itself never scrolls (long
 * lists scroll inside their own card); on phones only the essentials are shown.
 * Below ~640px of height it falls back to normal page scroll rather than crushing.
 */
export default function DashboardPage() {
  return (
    <>
      <MobileHome />
      <div className="max-md:hidden">
        <SiteHeader title="Dashboard" />
      </div>
      <div className="@container/main flex flex-1 flex-col gap-2.5 p-3 max-md:hidden md:gap-3 md:p-4 lg:px-6 @4xl/main:h-[calc(100svh-var(--header-height)-1rem)] @4xl/main:min-h-[38rem] @4xl/main:flex-none @4xl/main:gap-4 @4xl/main:overflow-hidden">
        <SectionCards />
        <div className="flex flex-col gap-2.5 md:gap-3 @4xl/main:grid @4xl/main:min-h-0 @4xl/main:flex-1 @4xl/main:grid-cols-[minmax(0,1fr)_22rem] @4xl/main:gap-4">
          <div className="contents @4xl/main:flex @4xl/main:min-h-0 @4xl/main:flex-col @4xl/main:gap-4">
            <MonthlyChart className="order-2 @4xl/main:min-h-0 @4xl/main:flex-[1_1_0]" />
            <RecentInvoices className="order-3 @4xl/main:min-h-0 @4xl/main:flex-[1_1_0]" />
          </div>
          <div className="contents @4xl/main:flex @4xl/main:min-h-0 @4xl/main:flex-col @4xl/main:gap-4">
            <NeedsAttention className="order-1 @4xl/main:min-h-0 @4xl/main:flex-[1_1_0]" />
            <UpcomingDue className="order-4 hidden @4xl/main:flex @4xl/main:min-h-0 @4xl/main:flex-[1_1_0]" />
            <StatusBreakdown className="order-5 hidden @4xl/main:flex @4xl/main:shrink-0" />
          </div>
        </div>
      </div>
    </>
  )
}
