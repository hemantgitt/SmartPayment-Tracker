import type { Metadata } from "next"

import { SettingsForm } from "@/components/settings/settings-form"
import { ViewportLock } from "@/components/viewport-lock"
import { SiteHeader } from "@/components/site-header"

export const metadata: Metadata = { title: "Settings" }

export default function SettingsPage() {
  return (
    <>
      {/* App bar for phones/tablets (no New invoice here); from xl the in-page title replaces it. */}
      <div className="contents xl:hidden">
        <SiteHeader title="Settings" showNewInvoice={false} hideSearch hideBell />
      </div>
      <ViewportLock className="mx-auto flex w-full max-w-[1400px] flex-1 flex-col gap-5 p-4 lg:px-6 lg:py-6">
        <h1 className="hidden text-2xl font-semibold tracking-tight xl:block">Settings</h1>
        <SettingsForm />
      </ViewportLock>
    </>
  )
}
