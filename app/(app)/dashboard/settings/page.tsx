import type { Metadata } from "next"

import { SettingsForm } from "@/components/settings/settings-form"
import { SiteHeader } from "@/components/site-header"

export const metadata: Metadata = { title: "Settings" }

export default function SettingsPage() {
  return (
    <>
      <SiteHeader title="Settings" />
      <div className="flex flex-1 flex-col gap-4 p-4 lg:p-6">
        <SettingsForm />
      </div>
    </>
  )
}
