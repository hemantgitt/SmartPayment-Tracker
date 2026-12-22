import { AppSidebar } from "@/components/app-sidebar"
import { TabletSidebar } from "@/components/tablet-sidebar"
import { TopNav } from "@/components/top-nav"
import { MobileNav } from "@/components/mobile-nav"
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar"

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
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
      <SidebarInset className="max-md:pb-(--bottom-nav-height)">
        <TopNav />
        {children}
      </SidebarInset>
      <MobileNav />
    </SidebarProvider>
  )
}
