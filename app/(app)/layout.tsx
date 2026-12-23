import { redirect } from "next/navigation"

import { auth } from "@/auth"
import { AppSidebar } from "@/components/app-sidebar"
import { TabletSidebar } from "@/components/tablet-sidebar"
import { TopNav } from "@/components/top-nav"
import { MobileNav } from "@/components/mobile-nav"
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar"
import { UserProvider } from "@/components/user-provider"
import { DataSync } from "@/components/data-sync"
import { DataProvider } from "@/components/data-provider"
import { db } from "@/lib/db"
import { loadUserData } from "@/lib/invoice-queries"

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  // proxy.ts already sends visitors without a session to /login; this loads who they are.
  const session = await auth()
  if (!session?.user?.id) redirect("/login")
  const user = await db.user.findUnique({
    where: { id: session.user.id },
    select: { id: true, name: true, email: true, phone: true, image: true },
  })
  if (!user) redirect("/login") // account was deleted but the cookie is still valid
  const { clients, invoices, business, settings } = await loadUserData(user.id)

  return (
    <UserProvider user={user}>
      <DataProvider clients={clients} invoices={invoices} business={business} settings={settings}>
      <SidebarProvider
        style={
          {
            "--sidebar-width": "calc(var(--spacing) * 72)",
            "--header-height": "calc(var(--spacing) * 12)",
          } as React.CSSProperties
        }
      >
        <TabletSidebar />
        <AppSidebar variant="inset" collapsible="icon" />
        <SidebarInset className="max-md:pb-[calc(var(--bottom-nav-height)+1rem)]">
          <TopNav />
          {children}
        </SidebarInset>
        <MobileNav />
        <DataSync />
      </SidebarProvider>
      </DataProvider>
    </UserProvider>
  )
}
