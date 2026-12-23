import type { Metadata } from "next"

import { AuthShell } from "@/components/auth-shell"
import { ResetPasswordForm } from "@/components/password-reset-forms"

export const metadata: Metadata = {
  title: "Reset password",
  robots: { index: false, follow: false },
}

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}) {
  const { token } = await searchParams
  return (
    <AuthShell>
      <ResetPasswordForm token={typeof token === "string" ? token : ""} />
    </AuthShell>
  )
}
