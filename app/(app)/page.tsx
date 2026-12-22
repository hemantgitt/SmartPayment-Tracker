import type { Metadata } from "next"

import { DesktopDashboard } from "@/components/desktop-dashboard"
import { MobileHome } from "@/components/mobile-home"
import { SiteHeader } from "@/components/site-header"

export const metadata: Metadata = { title: "Dashboard" }

// Phones get MobileHome; tablet and desktop get DesktopDashboard.
export default function DashboardPage() {
  return (
    <>
      <MobileHome />
      <div className="max-md:hidden xl:hidden">
        <SiteHeader title="Dashboard" />
      </div>
      <div className="@container/main max-md:hidden">
        <DesktopDashboard />
      </div>
    </>
  )
}
